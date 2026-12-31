# Sources and licences

The website has no separate sources page. The credits that the terms below require are the small lines on the Quran, Hadith and Prayer times pages and one paragraph on the Terms page. **Keep those**: they are the condition for using the texts, and `npm test` checks that they are there.

| Material | Source and version | Terms | What we must do |
|---|---|---|---|
| Quran, Arabic | Tanzil Project, Uthmani 1.1 | CC BY 3.0, text may not be changed | Credit and link to tanzil.net |
| Quran, Arabic in standard spelling | Tanzil Project, simple text, through a public mirror | CC BY 3.0 | Used only to compare quotations, never shown |
| Quran, English | Saheeh International through QuranEnc.com | Free to republish unchanged with credit and version | See the note below |
| Quran, English | Marmaduke Pickthall, 1930 | Public domain | Nothing |
| Hadith | HadeethEnc.com, English 1.25.0, 2,328 hadiths | Free to republish unchanged. Full terms in `data/hadith/TERMS.md` | Credit, show the version, keep up with new versions, no unsuitable adverts beside it |
| Hadith numbers | Matched by us against the Arabic text of the collections | Our work | 1,420 matched, by wording and by the Companion who reports it. The rest show the collection only |
| Recitation | Mishary Alafasy through cdn.islamic.network | Free for personal and educational use | **Ask permission before earning money from the site** |
| Tafsir | Links to Quran.com | Links only, nothing copied | Nothing |
| Prayer times, qibla | Adhan (MIT) | Open source | Keep the licence |
| Places | GeoNames | CC BY 4.0 | Credit |
| Fonts, icons | Playfair Display, Inter, Amiri, IBM Plex Sans Arabic (OFL), Lucide (ISC) | Open source | Keep the licences |

The old website loaded the Muhammad Asad translation, which is under copyright. It is no longer used.

## How the data was checked

- The Arabic Quran text was compared with two other digital editions: no difference in letters. The standard-spelling text differs from it only in spelling, checked for all 6,236 verses.
- `data/SHA256SUMS` lets `npm test` detect any later change to the source files.
- Every verse and hadith quoted in an article, dua, lesson or quiz is pulled from the data at build time. If a reference does not exist, the build fails.
- Hadith grades are HadeethEnc's: 2,139 sahih, 171 hasan and 18 with a condition, shown as "See grading note". Scholars sometimes grade the same hadith differently.

## Still to confirm

- The Saheeh International file came through a public mirror that does not state its version, and a few verses have no full stop at the end. Download the current file from [quranenc.com](https://quranenc.com), compare it, and add its version number to the Terms page.
- **No article has been reviewed by a qualified scholar yet**, and every article says so. To record a review, add `reviewedBy: { name: '…', role: '…', date: '…' }` to that article in `src/content/articles.mjs`. The page shows the reviewer once every article on it has one.

## Updating

Replace the file in `data/`, update `data/SHA256SUMS`, run `npm run build` and `npm test`.
