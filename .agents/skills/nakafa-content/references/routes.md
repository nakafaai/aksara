# Public routes

A released lesson address is a promise to every learner, search engine, and
link that holds it. It keeps answering after the section behind it is split,
renamed, or retired. `bun run routes`, part of the gate, refuses a change that
drops one.

## What answers an address

- A live section answers
  `/<locale>/<namespace>/<domain slug>/<lesson slug>/<section slug>` for every
  locale in its `section.ts` `routeSlugs`.
- A retired section in its lesson's `source.ts` `retired` list keeps its old
  addresses. Publication signs each one as a `formerPaths` entry of its
  successor, and Nakafa answers it with a permanent redirect (308) to the
  successor in the same locale, in one hop.

## Split a section

Follow every step, in order, for each section you split.

1. Before deleting anything, open the old `section.ts` and its `en.mdx`. Note
   the exact `routeSlugs` of every locale, the title, and the first H2.
2. Create the new section folders, each with its `section.ts` and its MDX in
   every locale the old section had, and list them in the lesson's `sections`
   in teaching order.
3. Choose the successor: the new section that continues the old page's opening
   topic, which is what a learner landing on the old address expects to read
   first. Compare the old title and first H2 with each new section's title and
   first H2. Do not choose by the wording of the old slug or by folder order.
4. Keep the old routes on the successor itself when its content is the old
   page's opening topic and its own new routes are not yet released: give the
   successor the old `routeSlugs` unchanged, and the address keeps answering
   with no `retired` entry. Never give an old address to a section on another
   topic, even one whose new slug matches the old wording.
5. Otherwise add one `retired` entry to the lesson's `source.ts`, with the old
   `routeSlugs` copied byte for byte. `retired` sits between `kind` and
   `routeSlugs`:

   ```ts
   kind: "lesson",
   retired: [
     {
       routeSlugs: {
         en: "electrons-diodes-and-transistors",
         id: "elektron-dioda-dan-transistor",
         de: "elektronen-dioden-und-transistoren",
         ms: "elektron-diod-dan-transistor",
       },
       slug: "diode-transistor",
       successor: "electron",
     },
   ],
   routeSlugs: {
   ```

   `slug` is the old section folder, and `successor` is a live section folder
   of the same lesson.
6. Delete the old folder and run `bun run routes`. It names every old route
   that no live or retired section answers, with the entry to add.
7. Search the corpus for each old slug (`grep -rn "<old slug>" packages/corpus`)
   and repoint every internal link to the new section whose topic the link's
   anchor text names. That section is not always the successor.
8. State each successor choice, with the old title and the successor's title,
   in the pull request body.

## Rename a section's routes

Keep the folder, change its `routeSlugs`, and add a `retired` entry whose
`slug` and `successor` are both that folder. List only the locales whose slug
changed, each with its old slug.

## Retire a successor later

When a section that other `retired` entries name as `successor` is split or
removed itself, point each of those entries at its new successor in the same
change, so every old address still moves in one hop. Never delete a `retired`
entry: `bun run routes` refuses it.

## What the gate refuses

- `bun run routes`: a deleted or edited section whose old route no live or
  retired section of its lesson answers; a dropped `retired` entry; and a
  change of a lesson's own `routeSlugs`, which would move every section.
- The registry: a `successor` that is not a live section of the lesson
  (`MaterialSuccessorError`), and a retired route that a live section or
  another retired entry already answers in that locale (`MaterialRouteError`).

Moving a section into another lesson and renaming a lesson have no succession
support yet. Ask the owner before either.
