import { useLiveQuery } from 'dexie-react-hooks'
import { getDictionaryArticle, getDictionaryInfo } from '../../db/dictionary-store'
import { DictionaryDownload } from './dictionary-download'

/**
 * A word's article in Easton's Bible Dictionary, with its credit line; until the dictionary is
 * downloaded, a row to download it.
 */
export function DictionaryArticle({ headword }: { headword: string }) {
  const info = useLiveQuery(async () => (await getDictionaryInfo()) ?? null)
  const article = useLiveQuery(async () => ({ headword, found: info ? ((await getDictionaryArticle(headword)) ?? null) : null }), [info?.textHash, headword])
  if (info === undefined) return null
  if (info === null) return <DictionaryDownload compact />
  if (article?.headword !== headword) return null
  if (!article.found) return <p className="text-sm text-ink-muted">Easton’s Bible Dictionary has no article for this word.</p>
  return (
    <div>
      <p className="text-sm font-semibold">{article.found.title}</p>
      <div className="mt-1 flex flex-col gap-2 text-sm leading-relaxed">
        {article.found.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-muted">
        {info.attribution}{' '}
        <a href={info.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-accent">
          Source
        </a>
      </p>
    </div>
  )
}
