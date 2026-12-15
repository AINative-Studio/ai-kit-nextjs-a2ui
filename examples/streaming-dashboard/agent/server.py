"""
Streaming metrics dashboard A2UI agent.

Demonstrates A2UIStreamingRenderer's real behavior: it shows a single
`fallback` while waiting for the agent's createSurface message to
arrive (connect-time loading, not per-widget), then renders every
declared metric widget at once - all in one Server Component render
per request, with NO client-side subscription to later updateDataModel
pushes (A2UIStreamingRenderer never wires up
createStreamingSurface's onDataModelChange at all, unlike the
long-lived A2UIRenderer client component). So "live" data here means
the client component in app/dashboard/LiveRefresh.tsx calling
useA2UICache().invalidate() on an interval, which re-runs the whole
Server Component tree against a brand-new agent connection - this
agent randomizes each connection's initial values (and takes a
simulated ~1.2s to "aggregate" them) so every refresh visibly shows
the loading skeleton again before fresh numbers appear, an honest
reflection of what router.refresh() actually costs.

Usage:
    pip install websockets
    python server.py
"""

import asyncio
import json
import random

import websockets

SURFACE_ID = "metrics-dashboard"

METRICS = [
    {"id": "requests-per-sec", "label": "Requests/sec", "key": "rps", "base": 842.0, "suffix": "", "decimals": 0},
    {"id": "error-rate", "label": "Error rate", "key": "errorRate", "base": 0.4, "suffix": "%", "decimals": 1},
    {"id": "p99-latency", "label": "P99 latency", "key": "p99", "base": 128.0, "suffix": "ms", "decimals": 0},
    {"id": "active-users", "label": "Active users", "key": "activeUsers", "base": 3104.0, "suffix": "", "decimals": 0},
]


def format_value(metric: dict, value: float) -> str:
    return f"{value:.{metric['decimals']}f}{metric['suffix']}"


def dashboard_components() -> list[dict]:
    components = [
        {"id": "dashboard-heading", "type": "heading", "properties": {"level": 2, "value": "Live metrics"}},
    ]
    for metric in METRICS:
        components.append(
            {"id": f"{metric['id']}-label", "type": "text", "properties": {"value": metric["label"]}}
        )
        components.append(
            {"id": f"{metric['id']}-value", "type": "text", "properties": {"value": f"/metrics/{metric['key']}"}}
        )
        components.append({"id": f"{metric['id']}-divider", "type": "divider", "properties": {}})
    return components


def current_data_model() -> dict:
    return {
        "metrics": {
            metric["key"]: format_value(metric, metric["base"] * (1 + random.uniform(-0.08, 0.08)))
            for metric in METRICS
        }
    }


async def handle_connection(websocket):
    # Simulate a backend aggregation step that takes a moment, so
    # A2UIStreamingRenderer's `fallback` genuinely shows for a beat
    # before the dashboard appears - matching the "no full-page
    # blocking" / "skeleton UI shows while loading" acceptance
    # criteria at the connect-time granularity the library actually
    # supports. Every connection (including each LiveRefresh-triggered
    # router.refresh()) gets freshly randomized values, so repeated
    # refreshes visibly show different numbers.
    await asyncio.sleep(1.2)

    await websocket.send(
        json.dumps(
            {
                "type": "createSurface",
                "surfaceId": SURFACE_ID,
                "components": dashboard_components(),
                "dataModel": current_data_model(),
            }
        )
    )


async def main():
    async with websockets.serve(handle_connection, "localhost", 8790):
        print("Streaming dashboard agent listening on ws://localhost:8790")
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
