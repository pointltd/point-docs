---
title: AI assistant
description: "Connect an AI app to Partha and ask about your business."
navigation:
  icon: i-lucide-sparkles
---

You can connect an AI app to Partha and then ask about your business in a chat. The app sees one business, with your own rights and never more.

::note
Any account can connect an AI app with **Read only**: the app looks things up and cannot change anything. **Read and write** is not open yet for all accounts.
::

::warning
**Claude** on the web (claude.ai) and **Claude Code** are checked and work with Partha. The Claude computer app and phone app are not checked yet. ChatGPT is not supported yet.
::

## What it can do today

Today the assistant answers questions about your warehouse. Ask in your own words.

| What you can ask about | Example question |
| --- | --- |
| You and your :term[points]{id="point"} | "Who am I, and which points do I have?" |
| **Products** | "Find products with cola in the name." |
| **Categories** | "Which categories do I have?" |
| **Suppliers** | "Do I have a supplier called Sharq?" |
| **Stock** | "How much cola do I have?" |
| **Running low** | "What is running low?" |
| What your stock is worth | "What is my stock worth?" |
| **Goods received** | "What did we receive today?" |
| **Moved between points** | "What did we move between points this month?" |
| **Goods taken out** (write-offs) | "What did we write off this month?" |
| **Stock counts** | "Show my stock counts." |

You can also ask about one thing from a list, for example "Show receipt GR-000001."

- The assistant sees only what you may see in Partha.
- A long list is cut short. The answer says how many more there are and links to the full screen in Partha.
- You can type a name in Cyrillic or Latin letters: "kola" finds "Кола". A typing mistake is not corrected.
- When a name fits several things, the assistant asks which one you mean.
- To see what your stock is worth you need the access **See costs and profit**.
- If you ask very many questions very fast, you have to wait a minute.

## What it cannot do yet

- Tell you the prices you sell at.
- Answer about sales, your team or your settings, or anything else outside the warehouse.
- Change anything: it cannot add, edit or remove.

::card-group
  ::card
  ---
  icon: i-lucide-plug
  title: Connect Claude
  to: /en/ai-assistant/connect-claude
  ---
  Add Partha to Claude or Claude Code and choose what it may do.
  ::

  ::card
  ---
  icon: i-lucide-message-circle
  title: Connect ChatGPT
  to: /en/ai-assistant/connect-chatgpt
  ---
  Not supported yet.
  ::

  ::card
  ---
  icon: i-lucide-list-checks
  title: Connected apps
  to: /en/ai-assistant/connected-apps
  ---
  See what is connected, limit it or revoke it.
  ::
::
