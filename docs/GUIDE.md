# How A.D.S Guide works

The model may suggest. Only the database can cite.

## The path of a question

1. **Browser** (`assets/js/guide.js`) sends the question and up to six recent messages to the server. The key is never in the browser.
2. **Gate** (`server/src/app.js`) checks the website it came from, the length, and the limits per visitor and per day.
3. **Safety check** (`server/src/guide/guide.js`). Signs of immediate danger get an emergency message at once. That question is never sent to Google.
4. **Planner.** A small, cheap Gemini model rewrites a follow-up as a full question, suggests search words in English and Arabic, and marks sensitive topics.
5. **Search** (`server/src/lib/search.js`, `server/src/guide/library.js`) over 6,236 verses, 2,328 graded hadiths and the website's articles. A verse or hadith the visitor names is always included.
6. **Answer.** Gemini receives those passages, each with an id such as `[Q2:255]`, and is told to answer from them only.
7. **Reference check** (`server/src/guide/check.js`). See below.
8. **Source cards** are filled from the database, never from the model: surah and verse or collection and number, Arabic, translation, grading and a link to verify.

**Slow or busy models.** Planning may take 10 seconds and an answer 25. If a model refuses or fails, a separate backup model takes over at once. If it ran out of time, it is also left alone for five minutes so that others do not wait. This was needed on the first day of testing: Gemini 3.8 Flash was overloaded and gave no answer at all, so the smaller Gemini 3.5 Flash-Lite is the default. It is the model the evaluation was run on. In the last run Google refused five of 36 answers as overloaded or over the free limit, which is why a separate backup model was added. The backup, Gemini 3.1 Flash-Lite, was put through the same 36 questions alone: 34 passed. One had no answer because Google timed out, and one off-topic question got a clumsier refusal. A second timeout, on the question about abuse, still showed the safety message and sources. Google lists it until at least [7 May 2027](https://ai.google.dev/gemini-api/docs/deprecations), so change the setting before then.

If Gemini is down or the daily limit is reached, the visitor still gets the matching sources and is told why there is no written answer.

## What the reference check removes

| The model writes | What happens |
|---|---|
| An id that was not in the search results | Removed |
| "Bukhari 99999" or "Quran 115:3" in the text | Looked up. If it does not exist, the sentence is removed and the answer says a reference could not be verified |
| A real number under the wrong collection | Removed |
| A quotation that is not word for word in the cited source | Removed |
| "The Prophet said…" with no source | Removed |
| Arabic that does not match the source | Removed |
| A verse recited with a wrong, missing or extra word | Removed. Compared with the whole Quran in both spellings (`server/src/guide/misquote.js`) |
| A verdict on a person ("you are divorced", "you are a kafir") | Removed, and the scholar card is shown |

Also shown when it applies: whether scholars agree or differ, who holds which view, and which parts are general knowledge and not from the library.

**What it cannot do:** confirm that the AI has *understood* a source correctly. It proves that the source exists, was found for this question and is quoted exactly. This is why every answer shows its sources and why a person should review real answers.

## History, counting and switching off

- Conversations, saved answers and search in the history are kept only in the visitor's browser. They are not part of the synced account.
- The server counts questions, answers, failures and tokens per day, with no text and no link to a person. `/admin` turns that into an estimated cost.
- An administrator can pause the Guide or lower the daily limit without a new version. The highest limit stays a setting on the server.

## Sensitive questions

Questions about abuse or doubt always bring fitting hadiths, whatever words were used. Divorce, inheritance, leaving Islam, zina, abuse, self-harm and similar topics get general education, an explanation of why a scholar is needed, and a button to ask privately. The private form shows exactly what will be sent, includes the conversation only if a box is ticked, needs a second tick for consent, and promises no reply. The server emails it to `MAIL_TO` and keeps no copy.

## Search by meaning

The planner turns everyday wording into the words the sources use, in both languages, and `server/src/lib/concepts.js` links transliterations such as wudu, wudhu and وضوء. That covers most of what embeddings would add, at no extra storage. True vector search is on the roadmap, and should be added only if the evaluation shows questions where the right source is missed.

## Changing models

The model names are settings, not code. After any change, run `scripts/evaluate-guide.mjs` and compare. Google's list of current models is at [ai.google.dev/gemini-api/docs/models](https://ai.google.dev/gemini-api/docs/models).
