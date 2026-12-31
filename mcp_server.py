#!/usr/bin/env python3
"""Zero-dependency Model Context Protocol (MCP) stdio server for AI Frontier Forge.

Connect Cursor, Claude Code, Windsurf, or any MCP-compatible IDE client to query
curated AI Agent engineering pitfalls, reusable prompt templates, architecture
diagrams, scenario questions, and hands-on Python lessons locally over stdio.

Requirements: Python 3.10+ standard library only (zero third-party packages).
Usage: python <repo-dir>/mcp_server.py
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

SERVER_NAME = "ai-frontier-forge"
SERVER_VERSION = "1.0.0"
DEFAULT_PROTOCOL_VERSION = "2024-11-05"

SYNONYM_GROUPS: tuple[tuple[str, ...], ...] = (
    ("工具调用", "函数调用", "tool calling", "function calling", "tool_choice"),
    ("幻觉", "抗幻觉", "事实核查", "hallucination", "grounding", "grounded"),
    ("上下文缓存", "提示词缓存", "context caching", "prompt caching", "kv cache"),
    ("上下文工程", "上下文压缩", "context engineering", "compaction", "context window"),
    ("混合检索", "混合召回", "hybrid search", "bm25", "rrf"),
    ("重排", "精排", "rerank", "reranker", "cross-encoder"),
    ("多智能体", "多agent", "multi-agent", "handoff", "orchestrator", "subagent"),
    ("反思", "自我纠错", "reflection", "self-correction", "critic"),
    ("评测", "评估", "基准测试", "eval", "evaluation", "benchmark"),
    ("护栏", "安全护栏", "越狱", "提示注入", "guardrail", "guardrails", "prompt injection"),
    ("可观测", "链路追踪", "observability", "tracing", "telemetry", "opentelemetry"),
    ("记忆", "长期记忆", "会话记忆", "memory", "episodic"),
    ("结构化输出", "structured output", "json schema", "pydantic"),
    ("流式", "首字延迟", "streaming", "sse", "ttft"),
    ("推理模型", "思维链", "reasoning", "chain of thought", "cot"),
    ("小模型", "端侧", "量化", "词表", "slm", "quantization", "vocab", "tokenizer"),
    ("沙箱", "代码执行", "sandbox", "code execution"),
    ("人机协同", "人工审批", "hitl", "human-in-the-loop", "approval"),
    ("路由", "意图识别", "router", "routing", "intent"),
    ("协议", "模型上下文协议", "mcp", "model context protocol", "a2a"),
    ("代码图谱", "安全审查", "code graph", "code review", "vulnerability"),
    ("工作树", "并发写隔离", "worktree", "git worktree"),
    ("召回率", "平均倒数排名", "recall@5", "mrr"),
)


def _build_synonym_map() -> dict[str, tuple[str, ...]]:
    out: dict[str, list[str]] = {}
    for grp in SYNONYM_GROUPS:
        lowered = [x.lower() for x in grp]
        for term in lowered:
            cur = out.setdefault(term, [term])
            for peer in lowered:
                if peer not in cur:
                    cur.append(peer)
    return {k: tuple(v) for k, v in out.items()}


SYNONYM_MAP = _build_synonym_map()


class ForgeDataStore:
    """Lazy reader over ./data/*.json relative to mcp_server.py."""

    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir
        self._loaded = False
        self.datasets: dict[str, list[dict[str, Any]]] = {}
        self.meta: dict[str, Any] = {}
        self.digests: list[dict[str, Any]] = []
        self.by_id: dict[str, tuple[str, dict[str, Any]]] = {}

    def ensure_loaded(self) -> None:
        if self._loaded:
            return
        self._loaded = True
        for kind in ("questions", "prompts", "pitfalls", "diagrams", "lessons", "scenario_paths", "knowledge_nodes"):
            p = self.data_dir / f"{kind}.json"
            items = json.loads(p.read_text(encoding="utf-8")) if p.exists() else []
            clean = [x for x in items if isinstance(x, dict)]
            self.datasets[kind] = clean
            for item in clean:
                iid = str(item.get("id") or "")
                if iid:
                    self.by_id[iid] = (kind, item)
        meta_p = self.data_dir / "meta.json"
        if meta_p.exists():
            self.meta = json.loads(meta_p.read_text(encoding="utf-8"))
        dig_p = self.data_dir / "digests.json"
        if dig_p.exists():
            raw_d = json.loads(dig_p.read_text(encoding="utf-8"))
            self.digests = [x for x in raw_d if isinstance(x, dict)]


def _tokenize(raw: str) -> list[str]:
    clean = str(raw or "").strip().lower()
    if not clean:
        return []
    parts = [t for t in re.split(r"[\s,，/|+;:()（）\[\]]+", clean) if t]
    return list(dict.fromkeys(parts))


def _item_haystack(item: dict[str, Any]) -> str:
    fields = (
        "id", "title", "subtitle", "summary", "topic", "vendor", "sub_tags",
        "scenario", "reference_answer", "use_case", "template",
        "symptom", "root_cause", "architectural_fix", "one_liner", "source_title",
        "deep_mechanism",
    )
    chunks: list[str] = []
    for f in fields:
        val = item.get(f)
        if isinstance(val, list):
            chunks.append(" ".join(str(x) for x in val))
        elif val:
            chunks.append(str(val))
    for kt in item.get("key_terms") or []:
        if isinstance(kt, dict):
            chunks.append(f"{kt.get('term', '')} {kt.get('plain', '')}")
    for sc in item.get("scenarios") or []:
        if isinstance(sc, dict):
            chunks.append(f"{sc.get('title', '')} {sc.get('business_pain', '')} {sc.get('solution_blueprint', '')}")
            for st in sc.get("flow_steps") or []:
                if isinstance(st, dict):
                    chunks.append(f"{st.get('label', '')} {st.get('how_to_steps', '')}")
    return " ".join(chunks).lower()


def _score_item(item: dict[str, Any], tokens: list[str], allow_or: bool = False) -> float:
    if not tokens:
        return 1.0
    hay = _item_haystack(item)
    title_l = str(item.get("title") or "").lower()
    tags_l = " ".join(str(x) for x in (item.get("sub_tags") or [])).lower()
    matched = 0
    score = 0.0
    for tok in tokens:
        variants = SYNONYM_MAP.get(tok, (tok,))
        hit = next((v for v in variants if v in hay), None)
        if not hit:
            if not allow_or:
                return 0.0
            continue
        matched += 1
        direct = hit == tok
        if tok in title_l:
            score += 12.0
        elif hit in title_l:
            score += 7.0
        if tok in tags_l or hit in tags_l:
            score += 5.0 if direct else 3.5
        score += 2.5 if direct else 1.5
    return score if matched > 0 else 0.0


def _preview_item(kind: str, item: dict[str, Any], site_url: str = "https://atcxigua.github.io/ai-frontier-forge/") -> dict[str, Any]:
    preview = (
        item.get("symptom")
        or item.get("use_case")
        or item.get("scenario")
        or item.get("one_liner")
        or item.get("summary")
        or item.get("subtitle")
        or ""
    )
    src_url = item.get("source_url") or ""
    if not src_url:
        base = site_url.rstrip("/") + "/"
        if kind == "scenario_paths":
            src_url = f"{base}#tab=scenarios&path={item.get('id', '')}"
        elif kind == "knowledge_nodes":
            src_url = f"{base}#tab=scenarios&scview=ranking&node={item.get('id', '')}"
    return {
        "id": item.get("id"),
        "kind": kind,
        "level": item.get("level") or item.get("difficulty") or "",
        "topic": item.get("topic") or "",
        "vendor": item.get("vendor") or "",
        "title": item.get("title") or "",
        "preview": str(preview)[:220],
        "source_url": src_url,
    }


TOOLS_SCHEMA: list[dict[str, Any]] = [
    {
        "name": "forge_overview",
        "description": "Return AI Frontier Forge public knowledge base summary, topics, unlocked counts, and latest issue digest.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "forge_search",
        "description": "Search unlocked AI Agent questions, prompt templates, production pitfalls, SVG architecture diagrams, and Python lessons (supports Chinese & English).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Keywords in Chinese or English, e.g. 'tool calling', '幻觉', 'BM25'"},
                "kind": {
                    "type": "string",
                    "enum": ["all", "questions", "prompts", "pitfalls", "diagrams", "lessons", "scenario_paths", "knowledge_nodes"],
                    "default": "all",
                },
                "topic": {"type": "string", "description": "Optional exact topic filter"},
                "level": {"type": "string", "description": "Optional level filter: L0, L1, or L2"},
                "limit": {"type": "integer", "default": 8, "minimum": 1, "maximum": 25},
            },
            "required": ["query"],
        },
    },
    {
        "name": "forge_get_asset",
        "description": "Fetch full structured details, reusable template/code, architectural fix, and primary source URL for an asset ID.",
        "inputSchema": {
            "type": "object",
            "properties": {"asset_id": {"type": "string", "description": "Asset ID such as k-..., p-..., q-..., d-..., or lesson-..."}},
            "required": ["asset_id"],
        },
    },
    {
        "name": "forge_audit_pitfalls",
        "description": "Audit an AI/Agent feature design or code summary against real-world production pitfalls and deterministic acceptance checks.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "design_summary": {"type": "string", "description": "Summary of the Agent/RAG/MCP workflow or code being built"},
                "topic": {"type": "string", "description": "Optional topic filter"},
                "limit": {"type": "integer", "default": 5, "minimum": 1, "maximum": 15},
            },
            "required": ["design_summary"],
        },
    },
]


def _dispatch_tool(store: ForgeDataStore, name: str, args: dict[str, Any]) -> dict[str, Any]:
    store.ensure_loaded()
    if name == "forge_overview":
        counts = {
            k: {"unlocked": sum(1 for x in v if not x.get("locked")), "total": len(v)}
            for k, v in store.datasets.items()
        }
        latest = store.digests[0] if store.digests else {}
        return {
            "server": SERVER_NAME,
            "generated_at": store.meta.get("generated_at", ""),
            "topics": store.meta.get("topics", []),
            "counts": counts,
            "latest_issue": {
                "issue_label": latest.get("issue_label", ""),
                "headline": latest.get("headline", ""),
                "top_trends": [t.get("tag") for t in (latest.get("top_trends") or []) if isinstance(t, dict)],
            },
        }

    if name == "forge_search":
        query = str(args.get("query") or "")
        kind_filter = str(args.get("kind") or "all")
        topic_filter = str(args.get("topic") or "").strip()
        level_filter = str(args.get("level") or "").strip().upper()
        limit = max(1, min(int(args.get("limit") or 8), 25))
        tokens = _tokenize(query)
        kinds = (
            ("questions", "prompts", "pitfalls", "diagrams", "lessons", "scenario_paths", "knowledge_nodes")
            if kind_filter == "all"
            else (kind_filter,)
        )
        site_url = str((store.meta.get("analytics") or {}).get("site_url") or "https://atcxigua.github.io/ai-frontier-forge/")
        scored: list[tuple[float, str, dict[str, Any]]] = []
        for k in kinds:
            for item in store.datasets.get(k, []):
                if item.get("locked"):
                    continue
                if topic_filter and str(item.get("topic") or "") != topic_filter:
                    continue
                lvl = str(item.get("level") or item.get("difficulty") or "").upper()
                if level_filter and lvl != level_filter:
                    continue
                s = _score_item(item, tokens, allow_or=False)
                if s <= 0 and len(tokens) > 1:
                    s = _score_item(item, tokens, allow_or=True) * 0.6
                if s > 0:
                    scored.append((s, k, item))
        scored.sort(key=lambda x: x[0], reverse=True)
        return {
            "query": query,
            "matched": len(scored),
            "results": [_preview_item(k, it, site_url) for _, k, it in scored[:limit]],
        }

    if name == "forge_get_asset":
        aid = str(args.get("asset_id") or "").strip()
        hit = store.by_id.get(aid)
        if not hit:
            return {"error": f"Asset '{aid}' not found."}
        kind, item = hit
        if item.get("locked"):
            return {
                "id": aid,
                "kind": kind,
                "title": item.get("title", ""),
                "locked": True,
                "notice": "This L3 deep-dive item is encrypted in the public release.",
            }
        return {"kind": kind, "asset": item}

    if name == "forge_audit_pitfalls":
        summary = str(args.get("design_summary") or "")
        topic_filter = str(args.get("topic") or "").strip()
        limit = max(1, min(int(args.get("limit") or 5), 15))
        tokens = _tokenize(summary)
        ranked: list[tuple[float, dict[str, Any]]] = []
        for pf in store.datasets.get("pitfalls", []):
            if pf.get("locked"):
                continue
            if topic_filter and str(pf.get("topic") or "") != topic_filter:
                continue
            s = _score_item(pf, tokens, allow_or=True)
            if s > 0:
                ranked.append((s, pf))
        ranked.sort(key=lambda x: x[0], reverse=True)
        checklist = [
            {
                "id": pf.get("id"),
                "severity": pf.get("severity"),
                "title": pf.get("title"),
                "symptom": pf.get("symptom"),
                "root_cause": pf.get("root_cause"),
                "architectural_fix": pf.get("architectural_fix"),
                "verification_anchor": pf.get("verification_anchor"),
                "source_title": pf.get("source_title"),
                "source_url": pf.get("source_url"),
            }
            for _, pf in ranked[:limit]
        ]
        return {"matched_pitfalls": len(ranked), "audit_checklist": checklist}

    raise ValueError(f"Unknown tool: {name}")


def _read_rpc_message() -> tuple[dict[str, Any] | None, bool]:
    first = sys.stdin.buffer.readline()
    if not first:
        return None, False
    stripped = first.strip()
    if not stripped:
        return {}, False
    if stripped.lower().startswith(b"content-length:"):
        length = int(stripped.split(b":", 1)[1].strip())
        while True:
            hdr = sys.stdin.buffer.readline()
            if not hdr or hdr in (b"\r\n", b"\n"):
                break
        body = sys.stdin.buffer.read(length)
        return json.loads(body.decode("utf-8")), True
    return json.loads(stripped.decode("utf-8")), False


def _write_rpc_message(payload: dict[str, Any], framed: bool) -> None:
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if framed:
        sys.stdout.buffer.write(f"Content-Length: {len(raw)}\r\n\r\n".encode("ascii") + raw)
    else:
        sys.stdout.buffer.write(raw + b"\n")
    sys.stdout.buffer.flush()


def serve_stdio(data_dir: Path) -> int:
    store = ForgeDataStore(data_dir)
    while True:
        try:
            msg, framed = _read_rpc_message()
        except Exception as exc:
            _write_rpc_message({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": str(exc)}}, False)
            continue
        if msg is None:
            return 0
        if not msg:
            continue
        method = str(msg.get("method") or "")
        req_id = msg.get("id")
        if req_id is None and method.startswith("notifications/"):
            continue
        try:
            if method == "initialize":
                client_proto = str((msg.get("params") or {}).get("protocolVersion") or DEFAULT_PROTOCOL_VERSION)
                result: dict[str, Any] = {
                    "protocolVersion": client_proto,
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": SERVER_NAME, "version": SERVER_VERSION},
                }
            elif method == "ping":
                result = {}
            elif method == "tools/list":
                result = {"tools": TOOLS_SCHEMA}
            elif method == "tools/call":
                params = msg.get("params") or {}
                tool_out = _dispatch_tool(store, str(params.get("name") or ""), dict(params.get("arguments") or {}))
                result = {
                    "content": [{"type": "text", "text": json.dumps(tool_out, ensure_ascii=False, indent=2)}],
                    "isError": False,
                }
            else:
                _write_rpc_message(
                    {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Method not found: {method}"}},
                    framed,
                )
                continue
            if req_id is not None:
                _write_rpc_message({"jsonrpc": "2.0", "id": req_id, "result": result}, framed)
        except Exception as exc:
            if req_id is not None:
                _write_rpc_message(
                    {
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "result": {"content": [{"type": "text", "text": f"Error: {exc}"}], "isError": True},
                    },
                    framed,
                )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="AI Frontier Forge local MCP stdio server (zero dependencies).")
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=Path(__file__).resolve().parent / "data",
        help="Path to exported ./data directory containing JSON assets",
    )
    parser.add_argument("--list-tools", action="store_true", help="Print MCP tool schemas as JSON and exit")
    args = parser.parse_args(argv)
    if args.list_tools:
        print(json.dumps(TOOLS_SCHEMA, ensure_ascii=False, indent=2))
        return 0
    return serve_stdio(args.data_dir)


if __name__ == "__main__":
    raise SystemExit(main())
