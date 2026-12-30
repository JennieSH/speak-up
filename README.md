# speak-up (開口說)

English | [繁體中文](README.zh-TW.md)

You understand English, but freeze when it's time to speak? speak-up gives you a few everyday situations each day, so you can practise until the words come out on their own. It's made for Traditional Chinese speakers: the interface and prompts are in Traditional Chinese.

**[Open the app](https://jenniesh.github.io/speak-up/)**

- **Speak first, then check**: each prompt describes a situation, not a sentence to translate word for word.
- **About 10 minutes a day**: 5 new sentences daily, with automatic reviews for the ones you struggle with.
- **151 everyday sentences**: covering common situations when living abroad, with other ways to say them and common mistakes.
- **Free, no sign-up**: works offline, and your practice history stays on your device.

| Home | Speak from a situation | Check and rate yourself | Save a phrase |
|---|---|---|---|
| ![Home screen showing how many cards are left today](docs/screenshots/home.png) | ![A situation in Chinese with keyword hints](docs/screenshots/situation.png) | ![The answer, alternatives, and rating buttons](docs/screenshots/answer.png) | ![Form for saving something you couldn't say](docs/screenshots/capture.png) |

## Getting started

1. Open <https://jenniesh.github.io/speak-up/> in Safari on your iPhone.
2. Tap **Share**, then **Add to Home Screen**.
3. From then on, **always open it from the Home Screen icon**. Safari and the Home Screen app keep separate records, so switching between them won't carry your progress over.

It has only been fully tested on iPhone. Other phones and desktop browsers may work, but not every feature is guaranteed.

## How to practise

1. Tap **開始練習** (Start practice) and read the situation.
2. **Say it out loud in English.** If you're stuck, tap **提示** (Hint) for keywords. You can also tap **錄音** (Record) to record yourself.
3. Tap **看答案** (Show answer) and listen to the example. You can slow it down, pause it, or play your own recording to compare.
4. Choose the result that fits best:

| Button | When to tap it | What happens next |
|---|---|---|
| **說不出來** (Couldn't say it) | You didn't finish, or the meaning was wrong | It comes back shortly, until you can say it |
| **有點卡** (A bit stuck) | You finished, but took more than 3 seconds to start or used a hint | You review it in a few days |
| **說得出來** (Got it) | You started within 3 seconds, without a hint | You review it after a longer gap, up to 30 days |

**You don't need to match the answer word for word.** If the meaning is right and people would understand you, it counts.

The built-in sentences cover six topics:

- Asking people to repeat or clarify
- Introductions and small talk
- Class discussions and sharing opinions
- Renting and homestays
- Travel and getting around
- Restaurants and ordering

When you first open the app, pick the topics you want, or practise only your own sentences. You can change this any time under **設定** (Settings) → **題庫** (Sentence library) → **分類** (Categories). Your progress is kept when you turn a topic off.

To focus on one topic for the day, choose it under **練習範圍** (Practice topic) on the home screen.

## Add your own sentences

Your own sentences come up before the built-in ones. There are two ways to add them:

### Option 1: With an AI assistant

Best when you **don't know how to say it in English**.

1. Go to **記一句** (Save a phrase), write down what you wanted to say, and tap **先記下來** (Save for now).
2. When you have time, open the saved note, tap **複製 prompt** (Copy prompt), and paste it into any AI assistant you use, such as ChatGPT, Claude, or Gemini.
3. Paste the whole reply back and tap **拆成卡片** (Turn into a card).
4. Check it and tap **存成卡片** (Save as a card).

The app never sends anything to an AI by itself. Only what you paste there is shared.

### Option 2: By hand

Best when you **already know how to say it in English**.

1. Go to **句子** (Sentences) and tap **新增** (Add).
2. Fill in the situation in Chinese and the English sentence. The other fields are optional.
3. Tap **儲存** (Save).

You can also edit the built-in sentences there to match how you'd say them, and app updates won't overwrite your changes.

### Your own categories

When editing a sentence, open **更多欄位** (More fields) → **分類** (Category), type a name, and tap **加入** (Add). You can then practise just that category under **練習範圍** (Practice topic), and the AI prompt offers it as a choice too. A category disappears once no sentence uses it.

Under **設定** (Settings) → **題庫** (Sentence library) → **分類** (Categories), you can turn your own categories on or off, and tap the pencil icon next to its name to rename or delete one. Deleting a category moves its sentences to **其他** (Other) and keeps your progress. Sentences without a category also go there. You can turn it on or off, but not rename or delete it.

## Back up your data

> [!WARNING]
> If you remove the app from your Home Screen or change devices, your sentences and practice history are gone. A backup file is the only way to get them back.

- **Back up**: go to **設定** (Settings) → **立即備份** (Back up now) → **Save to Files**. iCloud Drive is a good place for it. The home screen reminds you after 30 days without a backup. You can dismiss the reminder, and it comes back after 14 days if you still haven't backed up.
- **Restore**: go to **設定** (Settings) → **從備份檔還原** (Restore from a backup). This **replaces everything on your device** rather than merging, so pick your latest backup.
- **Restore built-in sentences**: **設定** (Settings) → **恢復內建句子** turns every built-in topic back on and changes the built-in sentences you edited back to the original text. Your progress and your own sentences are kept.
- **Clear everything**: **設定** (Settings) → **清空全部資料** deletes your sentences, practice history, and settings, as if you had just installed the app. Only a backup file can bring them back, so back up first.

## FAQ

**Why is there no sound?**
Turn off silent mode on your iPhone, then check the volume.

**Does it check my pronunciation?**
No. Speech recognition in iPhone web apps isn't reliable yet and can mark correct answers as wrong. Instead, you judge for yourself by listening to the example and your own recording.

**Do I have to record myself?**
No. You can practise without allowing the microphone. Recordings are never saved, and disappear when you move to the next card.

**I've finished for today. Can I do more?**
Yes. The home screen shows **再練 5 句新的** (Practise 5 more new sentences).

**How do I update the app?**
Tap **更新** (Update) when the home screen shows **有新版本** (New version available). If you don't see it, close the app completely and open it again.

**Can I use the sentences in Anki?**
Yes. Go to **設定** (Settings) and tap **匯出** (Export) next to **匯出 Anki CSV** (Export Anki CSV). The file contains sentences only, not your practice history, so it can't be used to restore your data.

## Under the hood

- **Front end**: React, TypeScript, and Vite, built as an offline-ready PWA with no back end.
- **Review scheduling**: uses the FSRS spaced repetition algorithm (`ts-fsrs`). The daily queue is worked out from your history, so you can close the app and pick up where you left off.
- **Data**: stored on the device in IndexedDB (Dexie). Backups are checked before restoring, and your existing data is kept if a restore fails.
- **iPhone audio**: works around silent recordings after playback and speech rate settings that have almost no effect.
- **Testing and deployment**: Vitest covers scheduling, backup and restore, and parsing AI replies. GitHub Actions tests and deploys every push to GitHub Pages.

For the project structure, editing sentences, deployment, and iPhone limitations, see the [development notes](docs/DEVELOPMENT.md) (in Traditional Chinese).
