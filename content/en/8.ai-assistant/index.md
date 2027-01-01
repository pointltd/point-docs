---
title: AI assistant
description: "Connect an AI app to Partha, ask about your business and do warehouse work."
navigation:
  icon: i-lucide-sparkles
---

You can connect an AI app to Partha and then ask about your business in a chat, and have it do warehouse work for you. The app works with one business, with your own rights and never more.

::note
When you connect an app, you choose **Read only** or **Read and write**. **Read only** is chosen at first: the app looks things up and cannot change anything. With **Read and write** it can also [change things in your warehouse](#what-it-can-change).
::

::warning
**Claude** on the web (claude.ai) and **Claude Code** are checked and work with Partha. The Claude computer app and phone app are not checked yet. ChatGPT is not supported yet.
::

## What it can do today

The assistant answers questions about your business. Ask in your own words. It can do this with both kinds of access.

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

## What it can change

It can change things only if you connected the app with **Read and write**. See [how to switch from read only](/en/ai-assistant/connect-claude#read-and-write).

| What it can change | Example request |
| --- | --- |
| **Products**, **Categories** and **Suppliers**: add and change | "Add the product Cola 1 l." |
| Goods receipts: start, change, add the goods to stock, undo | "Start a receipt from Sharq: 24 cola at 5.00 each." |
| Transfers between points: start, change, send, accept, undo | "Move 10 cola from Centre to Market." |
| Write-offs: start, change, take the goods out of stock, undo | "Write off 2 broken bottles of cola." |
| Stock counts: create, start, enter quantities, send for check, check differences, update the stock, cancel, undo | "Start a stock count at Centre." |
| Delete and bring back products, categories, suppliers, drafts and stock counts that are not started | "Delete the draft receipt you just made." |

## Safe by design

- The app can do only what you can do in Partha. Each step needs the same access as on screen, at that :term[point]{id="point"}.
- Finishing a document, updating the stock from a count, undoing and deleting are always shown first. Partha works out a preview of what will happen and gives it to the assistant. The change is accepted only for exactly what was shown, once, and within 10 minutes. If something changed in the meantime, the assistant has to show it again.
- A preview is not a question to you. Whether you are asked before a change depends on the AI app, see [Approvals in your AI app](#approvals).
- Ask to see it first: "Show me what you will save." Nothing is saved until the change itself is sent.
- If the app sends the same change again, for example after the connection broke, Partha does not save it twice.
- If the same new record is asked for again within 5 minutes, Partha refuses it and shows the first one. If you really want a second one, say so.
- If someone changed a record after the assistant read it, the change is refused. The assistant has to read the record again.
- If Partha cannot tell whether something was saved, the assistant says so. Look on screen before you do it again.

[]{#approvals}

## Approvals in your AI app

Your AI app has its own settings for when it asks you before it uses Partha. They are called approvals. The names of the actions are in English, as the app shows them.

| Action in the app | What it does | What to choose |
| --- | --- | --- |
| **Find a tool** | Looks for the right action. It changes nothing. | Always allow |
| **Run a reading tool** | Only looks things up. It changes nothing. | Always allow |
| **Run a changing tool** | Makes and changes drafts, products and suppliers. | Your choice |
| **Run a posting or deleting tool** | Finishes documents, updates the stock, undoes and deletes. | Ask every time |
| **Post a document** | Finishes a receipt, transfer or write-off. | Ask every time |

- If you allow **Run a changing tool**, you allow every change of that kind, not only one.
- Some actions are listed on their own, such as **Add products**. Set each one the same way: always allow what only looks things up, decide yourself about changes.

## Limits

- Each connected app can make at most 120 changes an hour. One step counts as one change, even with many lines in it.
- In one step: at most 100 new products, 200 lines of a document or 100 counted rows. A longer list goes in more steps.
- Several new products in one step are saved all together or not at all. If one is wrong, the answer says which one.
- The app cannot finish a document (add goods to stock, send, accept or write off) or undo it when it is over a certain amount, or has more than 10,000 on one line (pieces, kilograms and so on). A new document like that is saved as a draft, and you finish it on screen. The same goes for a large stock count.
- The amount is set for each currency. Ask the assistant what the limit of your business is. In a currency with no limit, the app cannot post or undo documents at all: do that on screen.

[]{#undo}

## Undo a change

- A finished document (goods added to stock, sent or written off) cannot be edited. Ask the assistant to undo it, or undo it on screen. The same rules apply as on screen. Undoing is final: record a new document if you still need it.
- Ask the assistant to bring back what it deleted. Do it in the same chat, while the assistant still knows which record you mean.
- A change to a product, category or supplier is undone by changing it back.
- Every change made through an app is in the [Activity log](/en/team/activity-log#filters). Choose **Made through** to see only those.
- To stop an app from changing anything at once, see [Connected apps](/en/ai-assistant/connected-apps).

## What it cannot do yet

- Change prices, settings, payments or sales.
- Fill in some fields: packing, storage places, batch numbers, the tax category of a line, expiry dates on transfer and write-off lines, translations of categories, the note of the point that accepts a transfer, and the batch and expiry date of extra goods found in a count. Fill these in on screen.
- Put the same product with the same expiry date twice on one goods receipt, even at two prices.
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
