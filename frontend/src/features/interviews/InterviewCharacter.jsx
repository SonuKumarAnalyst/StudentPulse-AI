import { useEffect, useRef } from 'react'

export default function InterviewCharacter({ state, speechClock }) {
  const mouthRef = useRef(null)
  useEffect(() => {
    if (state !== 'speaking') {
      mouthRef.current?.setAttribute('transform', 'translate(200 224) scale(1 .16) translate(-200 -224)')
      return undefined
    }
    let frame
    let last = 0
    const animate = (time) => {
      if (time - last > 32 && mouthRef.current) {
        last = time
        const clock = speechClock.current
        let opening = 0.16
        if (state === 'speaking' && clock.started) {
          const elapsed = performance.now() - clock.boundaryAt
          const position = Math.min(clock.text.length - 1, Math.max(0, clock.index + Math.floor(elapsed / (75 / clock.rate))))
          const letter = clock.text[position] || ' '
          const vowel = /[aeiou]/i.test(letter)
          const silent = /[\s,.!?;:]/.test(letter)
          opening = silent ? 0.16 : (vowel ? 0.8 : 0.4) + 0.18 * Math.sin(time / 47)
        }
        mouthRef.current.setAttribute('transform', 'translate(200 224) scale(1 ' + opening.toFixed(2) + ') translate(-200 -224)')
      }
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [state, speechClock])

  return <svg viewBox="0 0 400 330" className={'interview-character character-' + state} role="img" aria-label={'Pulse, the virtual interview character, ' + state}>
    <defs>
      <radialGradient id="pulse-bg" cx="50%" cy="32%" r="76%"><stop stopColor="#22536a"/><stop offset="1" stopColor="#0b2035"/></radialGradient>
      <linearGradient id="pulse-shell" x1="0" y1="0" x2=".85" y2="1"><stop stopColor="#e3f7f5"/><stop offset=".27" stopColor="#9fc9cc"/><stop offset=".59" stopColor="#528c98"/><stop offset="1" stopColor="#205368"/></linearGradient>
      <linearGradient id="pulse-body" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#81b7bc"/><stop offset=".5" stopColor="#285a70"/><stop offset="1" stopColor="#122f45"/></linearGradient>
      <linearGradient id="pulse-glass" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#203f54"/><stop offset=".6" stopColor="#0a2034"/><stop offset="1" stopColor="#14394d"/></linearGradient>
      <radialGradient id="pulse-eye"><stop stopColor="#f0fffa"/><stop offset=".32" stopColor="#91f6df"/><stop offset=".75" stopColor="#24bbad"/><stop offset="1" stopColor="#087e83"/></radialGradient>
      <filter id="pulse-shadow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <rect width="400" height="330" fill="url(#pulse-bg)"/>
    <g fill="none" stroke="#6ebcbf" opacity=".14">
      <circle cx="200" cy="150" r="133"/><circle cx="200" cy="150" r="155"/><circle cx="200" cy="150" r="177"/>
      <path d="M0 280H400M0 300H400M40 330L150 260M360 330L250 260"/>
    </g>
    <ellipse cx="200" cy="300" rx="119" ry="18" fill="#061420" opacity=".65" filter="url(#pulse-shadow)"/>
    <g className="pulse-body">
      <path d="M79 330 Q82 282 132 267 L160 256 H240 L268 267 Q318 282 321 330Z" fill="url(#pulse-body)" stroke="#6294a0" strokeWidth="2"/>
      <path d="M143 270 L166 257 H234 L257 270 L240 303 H160Z" fill="#102d46" stroke="#477d89" strokeWidth="2"/>
      <path d="M178 280 H222 L214 305 H186Z" fill="#087e83" stroke="#77d5c6" strokeWidth="1.5"/>
      <path d="M191 292h18" stroke="#a5ffdf" strokeWidth="3" strokeLinecap="round"/>
      <path d="M103 302l32-20M297 302l-32-20" stroke="#9cc8ca" strokeWidth="2" opacity=".55"/>
    </g>
    <g className="pulse-head">
      <path d="M196 74 L190 48 Q189 39 198 37" fill="none" stroke="#79a7b0" strokeWidth="5" strokeLinecap="round"/>
      <circle cx="199" cy="37" r="7" fill="#f47735" stroke="#ffc49c" strokeWidth="2"/>
      <g fill="url(#pulse-body)" stroke="#79a9b1" strokeWidth="2">
        <rect x="66" y="127" width="35" height="68" rx="17"/><rect x="299" y="127" width="35" height="68" rx="17"/>
      </g>
      <g fill="#22b6aa"><rect x="73" y="142" width="5" height="35" rx="2.5"/><rect x="322" y="142" width="5" height="35" rx="2.5"/></g>
      <path d="M90 142 Q92 78 153 68 Q200 59 247 68 Q308 78 310 142 L306 193 Q300 239 250 258 Q200 275 150 258 Q100 239 94 193Z" fill="url(#pulse-shell)" stroke="#9cc8ca" strokeWidth="2"/>
      <path d="M113 105 Q147 76 199 78 Q256 76 285 108" fill="none" stroke="#e1f8f2" strokeWidth="3" opacity=".65" strokeLinecap="round"/>
      <path d="M110 139 Q111 112 140 108 Q200 99 260 108 Q289 112 290 139 L286 186 Q283 207 260 211 Q200 222 140 211 Q117 207 114 186Z" fill="url(#pulse-glass)" stroke="#376171" strokeWidth="3"/>
      <path d="M125 128 Q177 110 233 117" fill="none" stroke="#bde8e4" opacity=".18" strokeWidth="4" strokeLinecap="round"/>
      <g className="pulse-eyes">
        {[156, 244].map(x => <g key={x}>
          <ellipse cx={x} cy="157" rx="23" ry="27" fill="#0a1827" stroke="#396977" strokeWidth="2"/>
          <ellipse cx={x} cy="157" rx="16" ry="20" fill="url(#pulse-eye)"/>
          <ellipse cx={x + 3} cy="159" rx="6" ry="11" fill="#0b3443"/>
          <circle cx={x - 5} cy="149" r="4" fill="#e5fff8"/>
        </g>)}
      </g>
      <g className="pulse-brows" fill="none" stroke="#70d9ca" strokeWidth="4" strokeLinecap="round">
        <path d="M136 128 Q154 119 173 128"/><path d="M227 128 Q246 119 264 128"/>
      </g>
      <g ref={mouthRef} transform="translate(200 224) scale(1 .16) translate(-200 -224)">
        <rect x="175" y="214" width="50" height="20" rx="10" fill="#10283b" stroke="#3a6e77" strokeWidth="2"/>
        <path d="M182 221 Q200 216 218 221" fill="none" stroke="#8df5db" strokeWidth="3" strokeLinecap="round"/>
        <path d="M185 230 Q200 234 215 230" fill="none" stroke="#21aa9f" strokeWidth="2" strokeLinecap="round"/>
      </g>
      <path d="M151 242 Q200 258 249 242" fill="none" stroke="#b9e3dc" opacity=".65" strokeWidth="2"/>
    </g>
  </svg>
}
