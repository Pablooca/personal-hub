export interface CheatSheet {
  id: string
  name: string
  /** Version the sheet was written against. */
  version: string
  /** Reference links: title and URL. */
  refs: [title: string, url: string][]
  /** Theory followed by examples, topic by topic, in the Markdown subset of `parse.ts`. */
  source: string
}
