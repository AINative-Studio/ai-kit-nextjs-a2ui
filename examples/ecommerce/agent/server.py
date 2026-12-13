"""
E-commerce cart A2UI agent.

The product's own title/description/price are plain static data the
Next.js page renders itself (see client/app/product/[slug]/page.tsx) -
that's what makes them visible to a crawler with no JavaScript at all.
This agent only owns the cart widget below the product details: an
agent-generated quantity slider, a running subtotal, and an "Add to
cart" action. A2UIServerRenderer pre-renders the cart's *initial*
state (quantity 1, the seed subtotal) on the server too, so the cart
widget itself isn't blank before the client WebSocket connects - only
its live interactivity needs the client runtime.

Usage:
    pip install websockets
    python server.py
"""

import asyncio
import json

import websockets

SURFACE_ID = "product-cart"
UNIT_PRICE_CENTS = 4900  # $49.00, matches the static product data in page.tsx


def cart_components(quantity: int) -> list[dict]:
    subtotal = (UNIT_PRICE_CENTS * quantity) / 100
    return [
        {"id": "cart-heading", "type": "heading", "properties": {"level": 3, "value": "Add to cart"}},
        {
            "id": "quantity-slider",
            "type": "slider",
            "properties": {
                "label": "Quantity",
                "value": "/cart/quantity",
                "min": 1,
                "max": 10,
                "step": 1,
                "showValue": True,
                "action": "set-quantity",
            },
        },
        {
            "id": "subtotal-text",
            "type": "text",
            "properties": {"value": f"Subtotal: ${subtotal:.2f}"},
        },
        {
            "id": "add-to-cart-button",
            "type": "button",
            "properties": {"label": "Add to cart", "action": "add-to-cart"},
        },
        {"id": "cart-status", "type": "text", "properties": {"value": "/cart/status"}},
    ]


def build_create_surface_message(quantity: int) -> dict:
    return {
        "type": "createSurface",
        "surfaceId": SURFACE_ID,
        "components": cart_components(quantity),
        "dataModel": {"cart": {"quantity": quantity, "status": ""}},
    }


async def handle_connection(websocket):
    quantity = 1
    cart_count = 0

    await websocket.send(json.dumps(build_create_surface_message(quantity)))

    async for raw_message in websocket:
        message = json.loads(raw_message)
        if message.get("type") != "userAction":
            continue

        action = message.get("action")
        context = message.get("context") or {}

        if action == "set-quantity":
            quantity = max(1, min(10, int(context.get("value", quantity) or quantity)))
            await websocket.send(
                json.dumps(
                    {
                        "type": "updateComponents",
                        "surfaceId": SURFACE_ID,
                        "updates": [
                            {
                                "id": "subtotal-text",
                                "operation": "update",
                                "component": cart_components(quantity)[2],
                            }
                        ],
                    }
                )
            )
            continue

        if action != "add-to-cart":
            continue

        cart_count += quantity
        await websocket.send(
            json.dumps(
                {
                    "type": "updateDataModel",
                    "surfaceId": SURFACE_ID,
                    "updates": [
                        {
                            "path": "/cart/status",
                            "operation": "set",
                            "value": f"{cart_count} item(s) in cart",
                        }
                    ],
                }
            )
        )


async def main():
    async with websockets.serve(handle_connection, "localhost", 8780):
        print("E-commerce cart agent listening on ws://localhost:8780")
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
