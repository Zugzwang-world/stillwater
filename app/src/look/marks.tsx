// The marks. Company marks are their own: Claude, OpenAI, Kimi and Ethereum from the simple-icons package, Kleros from
// its kleros-v2 repository, Arbitrum from its arbitrum-token-bridge repository, Gnosis from gnosischain/media-kit, USDC from cryptocurrency-icons.
// They belong to their owners and only say what is used here. Ana, the shops and both AIs are our drawings.
import type { CSSProperties, ReactNode } from 'react'
import { Logo } from './Logo.tsx'
import './marks.css'

// Also for drawings that are one SVG, where a <Mark> cannot stand. The box is 0 0 24 24, Kleros 0 0 48 48, USDC 0 0 32 32.
export const CLAUDE = 'm4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z'
export const OPENAI = 'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z'
export const KIMI = 'M21.765.351C22.998.351 24 1.353 24 2.586S22.998 4.82 21.765 4.82h-1.974c-.15 0-.26-.12-.26-.26V2.586A2.237 2.237 0 0 1 21.765.35M9.41 13.388l8.447-8.377c.16-.16.07-.471-.14-.471h-4.55s-.1.02-.14.06l-9.099 9.029c-.14.14-.35.02-.35-.21V4.81c0-.15-.1-.27-.221-.27H.22c-.12 0-.22.12-.22.27v18.57c0 .15.1.27.22.27h3.137c.12 0 .22-.12.22-.27v-3.79c0-.08.03-.16.08-.21l2.826-2.796c.07-.07.16-.08.241-.03l7.546 5.551a8.9 8.9 0 0 0 4.018 1.493c.12.01.23-.11.23-.27V19.76c0-.14-.08-.25-.19-.26a5.8 5.8 0 0 1-2.355-.942l-6.533-4.73c-.14-.09-.15-.32-.03-.441'
export const ETHEREUM = 'M11.944 17.97L4.58 13.62 11.943 24l7.37-10.38-7.372 4.35h.003zM12.056 0L4.69 12.223l7.365 4.354 7.365-4.35L12.056 0z'
export const KLEROS = 'M14.0937 3L38.2287 4.079L48 25.7943L34.2145 45.6406L9.94832 44.0863L0 20.5579L14.0937 3ZM31.7879 15.5172L14.2964 23.161L29.2505 34.7256L31.7879 15.5172ZM29.7628 11.687L15.7842 5.66695L12.8478 18.3244L29.7628 11.687ZM26.2197 37.6354L11.0277 26.7851L11.3952 41.4879L26.2197 37.6354ZM45.5734 25.7464L35.2209 15.2391L32.4884 35.4442L45.5734 25.7464ZM29.7816 39.9987L16.9691 43.3482L32.0365 44.3132L29.7816 39.9987ZM43.5503 30.5136L32.3348 38.8702L34.5634 43.2263L43.5503 30.5136ZM38.2453 7.11304L36.067 11.5859L44.1752 19.8297L38.2453 7.11304ZM35.5312 4.97263L21.293 4.39456L33.0378 9.53279L35.5312 4.97263ZM12.0145 7.04105L2.04155 19.6368L8.70928 21.0494L12.0145 7.04105ZM8.30723 23.5202L1.60736 22.1014L8.59816 38.5742L8.30723 23.5202Z'
export const USDC = 'M20.022 18.124c0-2.124-1.28-2.852-3.84-3.156-1.828-.243-2.193-.728-2.193-1.578 0-.85.61-1.396 1.828-1.396 1.097 0 1.707.364 2.011 1.275a.458.458 0 00.427.303h.975a.416.416 0 00.427-.425v-.06a3.04 3.04 0 00-2.743-2.489V9.142c0-.243-.183-.425-.487-.486h-.915c-.243 0-.426.182-.487.486v1.396c-1.829.242-2.986 1.456-2.986 2.974 0 2.002 1.218 2.791 3.778 3.095 1.707.303 2.255.668 2.255 1.639 0 .97-.853 1.638-2.011 1.638-1.585 0-2.133-.667-2.316-1.578-.06-.242-.244-.364-.427-.364h-1.036a.416.416 0 00-.426.425v.06c.243 1.518 1.219 2.61 3.23 2.914v1.457c0 .242.183.425.487.485h.915c.243 0 .426-.182.487-.485V21.34c1.829-.303 3.047-1.578 3.047-3.217z M12.892 24.497c-4.754-1.7-7.192-6.98-5.424-11.653.914-2.55 2.925-4.491 5.424-5.402.244-.121.365-.303.365-.607v-.85c0-.242-.121-.424-.365-.485-.061 0-.183 0-.244.06a10.895 10.895 0 00-7.13 13.717c1.096 3.4 3.717 6.01 7.13 7.102.244.121.488 0 .548-.243.061-.06.061-.122.061-.243v-.85c0-.182-.182-.424-.365-.546zm6.46-18.936c-.244-.122-.488 0-.548.242-.061.061-.061.122-.061.243v.85c0 .243.182.485.365.607 4.754 1.7 7.192 6.98 5.424 11.653-.914 2.55-2.925 4.491-5.424 5.402-.244.121-.365.303-.365.607v.85c0 .242.121.424.365.485.061 0 .183 0 .244-.06a10.895 10.895 0 007.13-13.717c-1.096-3.46-3.778-6.07-7.13-7.162z'

export const GNOSIS = 'M12.32 33.08C12.29 30.91 12.99 28.79 14.32 27.08L27.96 40.72C26.24 42.04 24.13 42.74 21.96 42.72C19.41 42.71 16.96 41.69 15.16 39.88C13.35 38.08 12.33 35.63 12.32 33.08Z M52.9 42.71C54.18 42.72 55.44 42.47 56.62 41.98C57.8 41.5 58.88 40.78 59.78 39.88C60.68 38.98 61.4 37.9 61.89 36.72C62.38 35.54 62.62 34.28 62.62 33C62.64 30.83 61.94 28.72 60.62 27L46.94 40.68C48.64 42.01 50.74 42.73 52.9 42.71Z M63.45 24.23C65.55 26.7 66.71 29.84 66.71 33.08C66.71 36.73 65.26 40.23 62.68 42.8C60.1 45.38 56.6 46.83 52.95 46.83C49.72 46.83 46.6 45.7 44.13 43.62L37.51 50.24L30.89 43.62C28.42 45.7 25.29 46.84 22.06 46.83C20.25 46.84 18.46 46.49 16.78 45.8C15.11 45.11 13.58 44.1 12.3 42.82C11.02 41.54 10 40.03 9.3 38.35C8.61 36.68 8.25 34.89 8.25 33.08C8.25 29.85 9.39 26.73 11.46 24.25L8.37 21.16L5.42 18.16C1.87 24 -0.01 30.71 -0 37.55C-0 42.47 0.97 47.33 2.85 51.87C4.73 56.42 7.48 60.54 10.96 64.02C14.44 67.49 18.56 70.25 23.11 72.13C27.65 74.01 32.51 74.97 37.43 74.97C47.35 74.97 56.86 71.03 63.88 64.02C70.9 57.01 74.85 47.5 74.86 37.58C74.92 30.74 73.06 24.02 69.5 18.19L63.45 24.23Z M64.54 11.74C61.05 8.07 56.85 5.15 52.19 3.15C47.54 1.16 42.52 0.13 37.46 0.14C32.39 0.14 27.38 1.16 22.72 3.16C18.07 5.15 13.86 8.07 10.37 11.74C9.46 12.74 8.57 13.74 7.74 14.81L37.43 44.49L67.12 14.78C66.34 13.7 65.47 12.69 64.54 11.74ZM37.46 37.56L14.46 14.56C17.47 11.52 21.05 9.11 25 7.47C28.95 5.84 33.18 5 37.46 5.02C41.74 5 45.97 5.83 49.92 7.47C53.87 9.11 57.46 11.52 60.46 14.56L37.46 37.56Z'

export const names = {
  stillwater: 'Stillwater', claude: 'Claude', openai: 'OpenAI', kimi: 'Kimi', arbitrum: 'Arbitrum', gnosis: 'Gnosis', kleros: 'Kleros', usdc: 'USDC', ethereum: 'Ethereum',
  circom: 'circom', ana: 'Ana', linen: 'Linen House', club: 'River Club', browser: 'Her browser', court: 'The court',
} as const
export type MarkName = keyof typeof names

const BLUE_A = 'M1435 1440l-121 332c-3 9-3 19 0 29l208 571 241-139-289-793c-7-18-32-18-39 0zM1678 882c-7-18-32-18-39 0l-121 332c-3 9-3 19 0 29l341 935 241-139z'
const WHITE_A = 'M1172 644H939c-17 0-33 11-39 27L401 2039l241 139 550-1507c5-14-5-28-19-28zM1580 644h-233c-17 0-33 11-39 27L738 2233l241 139 620-1701c5-14-5-28-19-28z'
const HEXAGON = 'M1250 77 L2282 673 V1865 L1250 2461 L218 1865 V673 Z'
/** Each mark in its own box: [the box, in one colour, in its own colours]. */
const marks: Partial<Record<MarkName, [string, ReactNode, ReactNode?]>> = {
  claude: ['0 0 24 24', <path d={CLAUDE} />, <path d={CLAUDE} fill="#d97757" />],
  openai: ['0 0 24 24', <path d={OPENAI} />],
  kimi: ['-1.5 -1.5 27 27', <path d={KIMI} />],
  ethereum: ['0 0 24 24', <path d={ETHEREUM} />],
  kleros: ['0 0 48 48', <path d={KLEROS} fillRule="evenodd" />, <path d={KLEROS} fillRule="evenodd" fill="#9013fe" />],
  gnosis: ['0 0 75 75', <path d={GNOSIS} />, <path d={GNOSIS} fill="#3e6957" />],
  arbitrum: ['100 0 2300 2500', <><path d={HEXAGON} fill="none" stroke="currentColor" strokeWidth="150" strokeLinejoin="round" /><path d={WHITE_A} /><path d={BLUE_A} opacity=".6" /></>,
    <><path d={HEXAGON} fill="#213147" stroke="#9dcced" strokeWidth="150" strokeLinejoin="round" /><path d={BLUE_A} fill="#12aaff" /><path d="M642 2179l85-232 170 141-159 146z" fill="#213147" /><path d={WHITE_A} fill="#fff" /></>],
  usdc: ['0 0 32 32', <><circle cx="16" cy="16" r="14.9" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d={USDC} transform="translate(1.6 1.6) scale(.9)" /></>, <><circle cx="16" cy="16" r="16" fill="#2775ca" /><path d={USDC} fill="#fff" /></>],
  ana: ['0 0 24 24', <><circle cx="16.2" cy="3.7" r="2.7" /><circle cx="12" cy="8.8" r="5" /><path d="M2.5 24 C2.5 18.4 6.6 15 12 15 S21.5 18.4 21.5 24 Z" /></>, <>
    <circle cx="12" cy="12" r="12" fill="var(--sky-sun)" /><circle cx="15.6" cy="4.3" r="2.3" fill="var(--ink)" /><circle cx="17.3" cy="5.4" r="1.05" fill="var(--paper)" />
    <path d="M4.2 21.1 C5 17.4 8 15.8 12 15.8 S19 17.4 19.8 21.1 A12 12 0 0 1 4.2 21.1 Z" fill="var(--paper)" /><path d="M10.3 13 H13.7 V16.6 C13.7 18 10.3 18 10.3 16.6 Z" fill="#e09a55" />
    <circle cx="12" cy="10" r="4.5" fill="#f0ae68" /><path d="M7.2 10.4 C6.7 6.6 9 4.7 12 4.7 S17.3 6.6 16.8 10.4 C16 8.9 14.7 8 12.9 7.9 C11 8.4 8.3 8.4 7.2 10.4 Z" fill="var(--ink)" />
  </>],
  linen: ['0 0 24 24', <><path d="M4 2 H20 L23.5 8.4 A2.9 2.9 0 0 1 17.8 9 A2.9 2.9 0 0 1 12 9 A2.9 2.9 0 0 1 6.2 9 A2.9 2.9 0 0 1 .5 8.4 Z" /><path d="M2.8 13.2 H21.2 V22.5 H2.8 Z M5.4 15.4 V20.3 H11 V15.4 Z M13.6 15.4 V22.5 H18.4 V15.4 Z" fillRule="evenodd" /></>, <>
    <circle cx="12" cy="12" r="12" fill="var(--water)" /><path d="M7.3 5 H16.7 L19.6 9.7 A2 2 0 0 1 15.8 10.2 A2 2 0 0 1 12 10.2 A2 2 0 0 1 8.2 10.2 A2 2 0 0 1 4.4 9.7 Z" fill="var(--paper)" />
    <path d="M6.3 13.2 H17.7 V18.8 H6.3 Z" fill="var(--sky-sun)" /><path d="M9.6 13.8 L10.9 13.2 C11.3 14.1 12.7 14.1 13.1 13.2 L14.4 13.8 L15.5 15.6 L14.2 16.4 V18.8 H9.8 V16.4 L8.5 15.6 Z" fill="var(--paper)" />
  </>],
  club: ['0 0 24 24', <><path d="M12 1 L23.5 9.5 H.5 Z" /><path d="M2.8 11.5 H21.2 V23 H2.8 Z M8 23 V18 A4 4 0 0 1 16 18 V23 Z" fillRule="evenodd" /></>, <>
    <circle cx="12" cy="12" r="11.3" fill="var(--sky-night)" stroke="var(--on-water-soft)" strokeWidth="1.4" /><circle cx="17.3" cy="6.6" r="2" fill="var(--paper)" />
    <path d="M11 5.6 L17.2 10.8 H4.8 Z" fill="var(--on-water-soft)" /><path d="M5.8 11.8 H16.2 V18.6 H5.8 Z" fill="var(--water)" /><path d="M8.4 18.6 V15.6 A2.6 2.6 0 0 1 13.6 15.6 V18.6 Z" fill="var(--sky-sun)" />
  </>],
  browser: ['0 0 24 24', <path d="M2.5 2.5 H21.5 A2 2 0 0 1 23.5 4.5 V19.5 A2 2 0 0 1 21.5 21.5 H2.5 A2 2 0 0 1 .5 19.5 V4.5 A2 2 0 0 1 2.5 2.5 Z M2.7 8.3 V19.3 H21.3 V8.3 Z M3 4.4 H5 V6.4 H3 Z M6.5 4.4 H8.5 V6.4 H6.5 Z" fillRule="evenodd" />],
  court: ['0 0 24 24', <path d="M10.9 1 H13.1 V3.6 L20.3 5 L23.8 13.5 A4.2 4.2 0 0 1 15.4 13.5 L18.3 6.7 L13.1 5.7 V20.6 H17.5 V23 H6.5 V20.6 H10.9 V5.3 L5.9 6.2 L8.6 13.5 A4.2 4.2 0 0 1 .2 13.5 L3.7 4.9 L10.9 3.6 Z M4.4 8.3 L2.6 13.3 H6.2 Z M19.6 8.3 L17.8 13.3 H21.4 Z" fillRule="evenodd" />],
}

interface Props { size?: number; label?: boolean | string; own?: boolean; className?: string; style?: CSSProperties }
/** One mark. It takes the colour of the text beside it, or with `own` the colours of its owner. `label` writes the name too. */
export function Mark({ of, size = 24, label, own, className = '', style }: Props & { of: MarkName }) {
  const words = label === true ? names[of] : label || undefined
  if (of === 'circom') return <span className={`mark ${className}`} style={style}><code style={{ fontSize: size * 0.72 }}>{words ?? names.circom}</code></span> // it has no small mark of its own
  const m = marks[of]
  return (
    <span className={`mark ${className}`} data-of={of} style={style}>
      {m ? <svg width={size} height={size} viewBox={m[0]} fill="currentColor" role={words ? undefined : 'img'} aria-label={words ? undefined : names[of]} aria-hidden={words ? true : undefined}>{(own && m[2]) || m[1]}</svg> : <Logo size={size} title={words ? undefined : names[of]} />}
      {words && <span>{words}</span>}
    </span>
  )
}

const speaks = { ana: "Ana's AI", shop: "The shop's AI" }
/** Who speaks: Ana's AI is pink and wears her bun, the shop's AI is blue under a seller's hat. Both are Claude, so both carry its mark. */
export function AI({ of, size = 40, label, className = '', style }: Omit<Props, 'own'> & { of: 'ana' | 'shop' }) {
  const words = label === true ? speaks[of] : label || undefined
  return (
    <span className={`mark ai-mark ${className}`} data-of={of} style={style}>
      <svg width={size} height={size} viewBox="0 -1 48 49" role={words ? undefined : 'img'} aria-label={words ? undefined : `${speaks[of]}, Claude`} aria-hidden={words ? true : undefined}>
        <circle cx="24" cy="11.5" r="8.5" className="ai-fill" />
        {of === 'ana' ? <circle cx="31.5" cy="4.6" r="4.6" className="ai-fill" /> : <path d="M24 -1 C28 3 35 7.5 42 9.2 C42.5 11 5.5 11 6 9.2 C13 7.5 20 3 24 -1 Z" className="ai-hat" />}
        <path d="M3 48 V38 C3 27.5 11 21.5 24 21.5 S45 27.5 45 38 V48 Z" className="ai-fill" />
        <path d={CLAUDE} className="ai-claude" transform="translate(13 24.5) scale(.92)" />
      </svg>
      {words && <span>{words}</span>}
    </span>
  )
}
/** What it is built with, as one line for the foot of a page. */
export const BuiltWith = ({ size = 22, className = '', words = 'Built with' }: { size?: number; className?: string; words?: string }) => (
  <p className={`built-with ${className}`}><span>{words}</span>{(['claude', 'gnosis', 'arbitrum', 'kleros', 'circom'] as const).map((of) => <Mark key={of} of={of} size={size} label />)}</p>
)
type Small = Omit<Props, 'label'>
export const ClaudeMark = (p: Small) => <Mark of="claude" {...p} />
export const KlerosMark = (p: Small) => <Mark of="kleros" {...p} />
export const ArbitrumMark = (p: Small) => <Mark of="arbitrum" {...p} />
export const GnosisMark = (p: Small) => <Mark of="gnosis" {...p} />
export const StillwaterMark = (p: Small) => <Mark of="stillwater" {...p} />
