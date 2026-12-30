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

The assistant answers questions about your business. Ask in your own words.

| What you can ask about | Example question |
| --- | --- |
| You and your :term[points]{id="point"} | "Who am I, and which points do I have?" |
| Your business and points: settings, working hours, contacts | "When is the Centre point open?" |
| Your team: roles, rights and invitations | "What may Anvar do?" |
| **Products** and **Categories** | "Find products with cola in the name." |
| **Suppliers** | "Do I have a supplier called Sharq?" |
| **Stock** and what is running low | "How much cola do I have?" |
| What your stock is worth | "What is my stock worth?" |
| Goods received, moved, written off and counted | "What did we write off this month?" |
| **Prices** and what items cost you | "Which items have no price?" |
| **Sales** | "What did we sell yesterday?" |
| One receipt | "Show receipt 125." |
| Cash and shifts | "Is the cash right for yesterday?" |
| Profit | "What was our profit this month?" |
| Tills: settings, problem sales, bank transfers | "Are there any problem sales?" |
| What you owe suppliers | "What do we owe our suppliers?" |
| **Activity log**: who changed what | "Who changed the price of cola?" |
| **Notifications** | "What is new for me?" |
| How to do something in Partha | "How do I receive goods from a supplier?" |

- The assistant sees only what you may see in Partha. For example, costs, profit and stock value need the access **See costs and profit**.
- A long list is cut short. The answer says how many more there are and links to the full screen in Partha.
- If you name no period, a sales or money report answers for today, in the time zone of the point, and says which period it used.
- You can type a name in Cyrillic or Latin letters: "kola" finds "Кола". A typing mistake is not corrected.
- When a name fits several things, the assistant asks which one you mean.
- In the totals of a list of sales, what was sold on debt has a figure of its own. A repayment made later does not change it.
- For one receipt, the cost of the goods and what you earned are what is left after refunds.
- A "how do I" answer comes from these help pages. The search matches words, not meaning: if it finds nothing, ask with the words you see on the screen.
- If you ask very many questions very fast, you have to wait a minute.

## What it cannot do yet

- Change anything: it cannot add, edit or remove.
- Tell you who owes you money, or look up a customer. A customer's name can still appear on a sale or a problem sale.
- Answer about your online shop or your promotions. A notification or reserved stock can still mention an online order.
- Do what is done on a screen only, such as inviting a person, changing what someone may do, changing your PIN or adding a till. Ask anyway: the assistant says where to do it and gives the link.

[]{#what-is-sent}

## What is sent to the AI app

What you type in the chat goes to the company that makes the AI app. So does everything Partha answers, which can include:

- your name, your business and its points, with their addresses, phones, emails and tax number;
- names of staff and what they may do;
- the phone and email of a staff member, only when you ask about that one person, and the email of each invitation;
- suppliers with their phone, email and address, and what you owe them;
- sales and amounts, prices and costs, stock and documents;
- names of customers on sales and problem sales;
- changes in the history, with the old and new values;
- notes and other text people typed, such as a reason or the text of a bank transfer.

You get only what your own rights show you. Partha never sends passwords, PIN codes, secret keys or invitation links. Typed text is sent as it was typed, so do not write secrets in notes.

The AI app's own rules apply to what it receives. An owner can switch AI apps off for the business in **Team**, see [AI apps of your staff](/en/ai-assistant/connected-apps#owners).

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
