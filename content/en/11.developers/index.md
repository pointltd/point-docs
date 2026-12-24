---
title: The shop API
description: "Let your own website or app sell what your business keeps in Partha."
navigation:
  icon: i-lucide-code
---

::note
The online shop is not open to everyone yet. You can read these pages now. The keys work only for a business where **Online shop** is switched on.
::

The shop API lets your own website or app sell what a business keeps in Partha. It reads the online catalog, prices a basket for a city, keeps carts, places orders and follows them, and signs customers in to their accounts.

## Base address

Every request goes to this address, over HTTPS:

```http
https://api.partha.co/shop/v1
```

Money is a whole number in minor units (for example dirams) with a currency code, so `1500` in `TJS` is 15.00. Quantities are decimal strings. Times are ISO 8601 in UTC.

## Keys

Send a key in the `Authorization: Bearer <key>` header. A key belongs to one business and one mode: a test key sees only test carts and orders. Make keys in the app: see [API keys](/en/online-shop/api-keys).

| Kind | Starts with | Where it belongs |
|------|-------------|------------------|
| **Server key** | `sk_test_` or `sk_live_` | Only on your own server. |
| **Storefront key** | `pk_test_` or `pk_live_` | In a website or an app. It works only from the web addresses you list on it. |

::caution
Never put a Server key into a web page or an app. Anyone can read it there and use it on your shop.
::

## Errors

An error has an HTTP status and a JSON body. Most errors hold a stable `code`. Decide on the code, not on the `message`.

```json
{ "message": "The total has changed. Quote again.", "code": "price_changed", "details": { "currency": "TJS", "total": 3600 }, "request_id": "req_example01" }
```

When fields of your request are refused, the answer is `422` with a list `errors` instead. Each entry names a field and has its own code.

```json
{ "errors": [ { "code": "city_not_served", "field": "city_code", "message": "The value is not valid." } ], "request_id": "req_example01" }
```

Every answer also has an `X-Request-ID` header, and error bodies repeat it as `request_id`. Keep it in your logs and give it to support.

New fields, codes and statuses can be added at any time. Ignore what you do not know.

## Changes in the shop

You do not need to ask about every order again and again. Partha sends changes to your server with [webhooks](/en/developers/webhooks), and lists them on request: see [Catch up on missed events](/en/developers/catch-up-with-events). A change can take up to 5 minutes to show up as an event.

The links in customer emails use other addresses (`/shop/link/v1`). They are not part of this API.

## Guides

::card-group
  ::card
  ---
  icon: i-lucide-flask-conical
  title: Make your first test order
  to: /en/developers/first-test-order
  ---
  From a new key to a cancelled test order.
  ::

  ::card
  ---
  icon: i-lucide-webhook
  title: Get events with webhooks
  to: /en/developers/webhooks
  ---
  Let Partha tell your server when something changes.
  ::

  ::card
  ---
  icon: i-lucide-shield-check
  title: Check that a message came from Partha
  to: /en/developers/check-signatures
  ---
  Code for Node, PHP and Python.
  ::

  ::card
  ---
  icon: i-lucide-rotate-ccw
  title: Catch up on missed events
  to: /en/developers/catch-up-with-events
  ---
  Read the events your server did not get.
  ::
::

## Reference

::card-group
  ::card
  ---
  icon: i-lucide-package
  title: "Reference: catalog"
  to: /en/developers/reference-catalog
  ---
  Products, categories and collections.
  ::

  ::card
  ---
  icon: i-lucide-shopping-cart
  title: "Reference: carts and orders"
  to: /en/developers/reference-orders
  ---
  Quotes, carts and orders.
  ::

  ::card
  ---
  icon: i-lucide-users
  title: "Reference: customers"
  to: /en/developers/reference-customers
  ---
  Sign-in, profile, addresses and orders of a customer.
  ::

  ::card
  ---
  icon: i-lucide-bell
  title: "Reference: events"
  to: /en/developers/reference-events
  ---
  The list of events and every webhook message.
  ::

  ::card
  ---
  icon: i-lucide-triangle-alert
  title: "Reference: errors and limits"
  to: /en/developers/reference-errors
  ---
  Every error code and the request limits.
  ::

  ::card
  ---
  icon: i-lucide-history
  title: API changelog
  to: /en/developers/changelog
  ---
  What changed in the API.
  ::
::
