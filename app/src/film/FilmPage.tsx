// The film, on still water. The page's waterline goes on where the one in the film's first picture ends. The files are app/public/film/stillwater.mp4 and, if there is one, poster.jpg.
import { useRef, useState } from 'react'
import { Waterline } from '../look/Ripple.tsx'
import './film.css'

export default function FilmPage() {
  const video = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const play = () => { setStarted(true); void video.current?.play() }
  return (
    <main className="film">
      <div className="f-stage">
      <div className="f-water"><Waterline color="var(--on-water)" /></div>
      <div className="f-screen">
        <video ref={video} src="/film/stillwater.mp4" poster={__FILM__.poster ? '/film/poster.jpg' : undefined} preload="metadata" playsInline controls={started} onPlay={() => setStarted(true)} />
        {!started && <button className="f-play" onClick={play} aria-label="Play the film"><svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="M7 4 L20 12 L7 20 Z" fill="currentColor" /></svg></button>}
      </div>
      </div>
      <p className="f-next"><a className="btn fact" href="#/judge">Judges start here</a><a className="btn light" href="#/shop">Open the shop</a></p>
    </main>
  )
}
