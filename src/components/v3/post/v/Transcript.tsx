// A video post's transcript under the video (PostV): a native <details>, closed, so the page stays the video's and the transcript is one quiet line.
// The text is in the server HTML whether it is open or not: search engines index content in disclosures that people can open, and AI crawlers,
// which do not run JavaScript, read it as is. Nothing here hides it any other way. Works without JavaScript; find-in-page opens it in Chrome.
export function Transcript({ paragraphs }: { paragraphs: string[] }) {
  if (!paragraphs.length) return null;
  return (
    <details className="pv-tr" data-rv="">
      <summary className="pv-tr__s">
        <span>Transcript</span>
        <span className="pv-tr__x" aria-hidden="true" />
      </summary>
      <div className="pv-tr__t">
        {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </details>
  );
}
