"""
Edge chat A2UI agent.

A2UIEdgeHandler opens a brand-new one-shot WebSocket connection per
HTTP request (one for the initial GET state fetch, one for each POST
userAction) - sendAgentAction/fetchA2UIState both connect, wait for
exactly one message back, then disconnect (see their own docstrings).
So this agent is intentionally stateless per connection: given a
userAction carrying a chat message, it replies with a single
updateDataModel pushing the bot's reply, then the connection closes
naturally once the handler's wait resolves. There is no persisted
conversation history on the agent side in this example - the chat
history is accumulated entirely client-side across requests (see
client/app/chat/ChatInterface.tsx).

Usage:
    pip install websockets
    python server.py
"""

import asyncio
import json
import random

import websockets

SURFACE_ID = "edge-chat"

REPLIES = [
    "Got it - tell me more.",
    "Interesting, go on.",
    "I hear you. What's next?",
    "Makes sense to me.",
    "Noted! Anything else?",
]


async def handle_connection(websocket):
    # fetchA2UIState's GET path (A2UIEdgeHandler) never sends anything
    # at all - it just connects and waits for createSurface - while
    # sendAgentAction's POST path sends a userAction immediately after
    # connecting. A short wait disambiguates the two: if nothing
    # arrives, this is a GET and the agent proactively sends
    # createSurface; if a userAction arrives, this is a POST and the
    # agent replies to it directly. 1s comfortably covers real network
    # latency while staying well under fetchA2UIState's 5s default
    # timeout, so a GET never times out waiting on this agent.
    try:
        raw_message = await asyncio.wait_for(websocket.recv(), timeout=1.0)
    except (asyncio.TimeoutError, websockets.exceptions.ConnectionClosed):
        await websocket.send(
            json.dumps(
                {
                    "type": "createSurface",
                    "surfaceId": SURFACE_ID,
                    "components": [],
                    "dataModel": {"reply": ""},
                }
            )
        )
        return

    message = json.loads(raw_message)
    if message.get("type") == "userAction" and message.get("action") == "send-message":
        # sendAgentAction puts the caller's `data` under the
        # protocol's `context` field, not `data` itself.
        user_text = str(message.get("context", {}).get("message", "")).strip()
        reply = random.choice(REPLIES) if user_text else "Say something!"
        await websocket.send(
            json.dumps(
                {
                    "type": "updateDataModel",
                    "surfaceId": SURFACE_ID,
                    "updates": [{"path": "/reply", "operation": "set", "value": reply}],
                }
            )
        )


async def main():
    async with websockets.serve(handle_connection, "localhost", 8795):
        print("Edge chat agent listening on ws://localhost:8795")
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
