---
title: "Online shop: delivery and online selling"
description: "Set up where you deliver, how you deliver and which points sell online."
navigation:
  icon: i-lucide-store
---

Customers can order from your business online, on your own website or app. Before that, decide where you deliver, how much it costs, how long it takes and which of your points ship the orders. Before you sell online, choose how your fiscal receipts are handled: through Partha, or outside Partha by your business itself. See [Choose how fiscal receipts are handled](/en/online-shop/fiscal-register#fiscal-choice).

**Online shop** is its own app in the menu. The daily pages come first: **Overview**, **Orders**, **Payments**, **Reports** and **Courier cash**. Under them are **Shop setup** (tabs **Delivery**, **Payment methods** and **Order rules**) and **For developers** (tabs **API keys** and **Webhooks**). You see only what your access allows.

::screenshot{src="menu/online-shop" alt="The menu of the Online shop app: the daily pages first, then Shop setup and For developers"}
::

**Customers** is in the **Business** menu, also when you do not sell online.

## What you need first

Partha does not make your website. You need your own website or app that sends orders to Partha, and a developer to connect it. Until the shop takes orders, the **Overview** page says this at the top.

[]{#setup}

## Set up the shop with the checklist

Open **Online shop**, then **Overview**. Under **Set up the online shop** are eight steps, with the number already done. If your business has several points, choose one in **Point**. Press a step to see what it needs, then press **Set up** to open its page. On a done step, **Change** opens it again. A step you may not do says **Ask the business owner.**

| Step | What it is |
|------|------------|
| **Online orders on** | The point takes online orders. |
| **Working hours** | The hours the point is open. |
| **Delivery or pickup** | A delivery zone with an option, or pickup at the point. |
| **Payment** | A payment method. |
| **Alert email** | An email that gets new orders. |
| **Team member for orders** | Someone who may manage orders at the point. The owner counts. |
| **Receipt register** | How fiscal receipts are handled. Test keys do not need it. |
| **Connect your website** | Your developer connects your website or app. |

**Delivery or pickup**, **Payment** and **Connect your website** are for the whole business, so once done they are ticked at every point.

::screenshot{src="online-shop/sell-online-from-a-point-3" alt="The online shop Overview with the setup checklist: eight steps, some done, and the next one open with the Set up button"}

### Back to setup

A page you open from the checklist says **Online shop setup, step … of 8** and has **Back to setup**. When your save completes the step, Partha takes you back to the checklist by itself and opens the next step.

### Connect your website

Open the step **Connect your website** and press **Copy for your developer**. It copies a short message with the link to the [guide for developers](/en/developers/first-test-order). The message never holds a key or anything about your business. Make a test key on the [API keys](/en/online-shop/api-keys) page and give it to your developer separately. The step is ticked when the first test order arrives.

### When the shop takes orders

Once a point is ready for live orders, or a live order has arrived, **Overview** shows how many orders wait, at all your points: **New**, **To pack**, **Ready** and **Needs attention**. Press a number to open that tab of [Orders](/en/online-shop/orders). You need the access to see orders.

**Already selling:** names the points that are ready. When every point is ready, the checklist is hidden: press **Setup checklist** to open it again.

::card-group
  ::card
  ---
  icon: i-lucide-map
  title: Set up delivery zones
  to: /en/online-shop/delivery-zones
  ---
  Group cities into zones, choose the points that ship to them and preview what a customer would see.
  ::

  ::card
  ---
  icon: i-lucide-truck
  title: Set up delivery options
  to: /en/online-shop/delivery-options
  ---
  Set the fee, the delivery time, the order-by time and the delivery days.
  ::

  ::card
  ---
  icon: i-lucide-store
  title: Sell online from a point
  to: /en/online-shop/sell-online-from-a-point
  ---
  Let a point take online orders and let customers collect them there.
  ::

  ::card
  ---
  icon: i-lucide-receipt-text
  title: Set up the fiscal register
  to: /en/online-shop/fiscal-register
  ---
  Enter your registration number and login and watch that receipts go out.
  ::

  ::card
  ---
  icon: i-lucide-file-badge
  title: Get a fiscal register
  to: /en/online-shop/get-a-register
  ---
  What to ask the tax authority for.
  ::

  ::card
  ---
  icon: i-lucide-globe
  title: The Online till and online sales in reports
  to: /en/online-shop/online-till
  ---
  Where online sales appear in tills and reports.
  ::

  ::card
  ---
  icon: i-lucide-package
  title: Orders
  to: /en/online-shop/orders
  ---
  See orders, confirm, decline or cancel them, and try test orders.
  ::

  ::card
  ---
  icon: i-lucide-key-round
  title: API keys
  to: /en/online-shop/api-keys
  ---
  Make keys for your website or server, test or live.
  ::

  ::card
  ---
  icon: i-lucide-webhook
  title: Webhooks
  to: /en/online-shop/webhooks
  ---
  Let Partha tell your website or server when something changes.
  ::

  ::card
  ---
  icon: i-lucide-wallet
  title: Payment methods
  to: /en/online-shop/payment
  ---
  Choose cash on delivery or transfer and enter the transfer details.
  ::

  ::card
  ---
  icon: i-lucide-sliders-horizontal
  title: Order rules
  to: /en/online-shop/order-settings
  ---
  Choose how orders are confirmed and set the limits.
  ::

  ::card
  ---
  icon: i-lucide-clipboard-check
  title: Work an order
  to: /en/online-shop/work-an-order
  ---
  Take an order from New to ready, courier or pickup.
  ::

  ::card
  ---
  icon: i-lucide-printer
  title: Print a pick list and packing slips
  to: /en/online-shop/print-pick-list-and-slips
  ---
  Print what to pick and the slips for the parcels.
  ::

  ::card
  ---
  icon: i-lucide-package-x
  title: Missing item or different weight
  to: /en/online-shop/missing-item-or-weight
  ---
  Tell the customer and let them accept or decline.
  ::

  ::card
  ---
  icon: i-lucide-banknote
  title: Payments
  to: /en/online-shop/payments
  ---
  Mark transfers paid and handle a different amount.
  ::

  ::card
  ---
  icon: i-lucide-bike
  title: Courier deliveries
  to: /en/online-shop/courier-deliveries
  ---
  The courier page: mark an order delivered or failed.
  ::

  ::card
  ---
  icon: i-lucide-undo-2
  title: Failed delivery
  to: /en/online-shop/failed-delivery
  ---
  Choose what happens when a delivery does not work out.
  ::

  ::card
  ---
  icon: i-lucide-wallet
  title: Courier cash
  to: /en/online-shop/courier-cash
  ---
  See the cash couriers still owe and how it is handed in.
  ::

  ::card
  ---
  icon: i-lucide-rotate-ccw
  title: Refunds
  to: /en/online-shop/refunds
  ---
  Pay a refund out, mark it paid and handle a failed one.
  ::

  ::card
  ---
  icon: i-lucide-wrench
  title: Fix a wrong delivery step
  to: /en/online-shop/undo-delivery
  ---
  Undo a delivery, reopen an order, close a pickup, waive a fee.
  ::

  ::card
  ---
  icon: i-lucide-mail
  title: Customer emails
  to: /en/online-shop/customer-emails
  ---
  Which email the customer gets at each step, and how to send one again.
  ::

  ::card
  ---
  icon: i-lucide-link
  title: Customer pages
  to: /en/online-shop/customer-pages
  ---
  What the customer sees on the order page and the receipt page, and how to give a link.
  ::

  ::card
  ---
  icon: i-lucide-bell-ring
  title: Needs attention
  to: /en/online-shop/needs-attention
  ---
  Orders and money problems that wait for a team member.
  ::

  ::card
  ---
  icon: i-lucide-chart-column
  title: Online shop reports
  to: /en/online-shop/reports
  ---
  Totals of your online orders, payments and deliveries.
  ::

  ::card
  ---
  icon: i-lucide-users
  title: Customers
  to: /en/online-shop/customers
  ---
  Find customers, see their orders and debts, block or delete them.
  ::

  ::card
  ---
  icon: i-lucide-user-round-check
  title: Customer accounts
  to: /en/online-shop/customer-accounts
  ---
  Let customers sign in with a code, and set the privacy page link.
  ::
::
