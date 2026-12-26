// Every word the voice says, in one place. The website plays them, tools/speak.ts records them, and the film uses the same lines.
// {name} is a cue: at that word the picture moves to what the name stands for (targets.ts). It is not spoken.
// A line changes? `npm run speak` records that line again, and only that one.
export interface Line { id: string; say: string; how?: string }
const page = <P extends string>(name: P, lines: Record<string, string>): Line[] => Object.entries(lines).map(([id, say]) => ({ id: `${name}.${id}`, say }))

/** The judges' path. Each line begins with what the hand does next, and the hand waits for the end of the line. */
export const judge = page('judge', {
  'ask': `Meet Ana. She is new in Chiang Mai, and she wants a red shirt for Christmas. So she asks her AI, the way more and more of us do.`,
  'pick': `It finds a few, and she taps the one she likes. So far, nothing new.`,
  'facts': `Here is what is new. Her measurements, her birthday, her PIN: they stay in a vault on her own device. Her AI never gets them.`,
  'seal': `What goes out is a seal. It shows that nobody changed her facts later, and it tells nobody what they are.`,
  'rule': `Now she decides, for this one shop. Every shop starts at Never. She allows a single question: does size M fit?`,
  'deal': `Two AIs make the deal. The shop's AI can be as clever as it likes. Hers holds no numbers, so there are none to get out of it.`,
  'price': `Nothing is paid until she approves. And next to the price stands the question a court would answer, if this goes wrong.`,
  'proof': `Now her device makes a proof. It says that M fits, and that she allowed this question, for this shop and this order.`,
  'held': `The contract checks it by itself, and only then holds her money. The shop learns that M fits. It does not learn her numbers.`,
  'cheat': `Let's try to cheat. First we carry her proof to another shop.`,
  'cheat2': `Refused. It was made for one shop only. Now she changes her rule, and somebody sends the old proof.`,
  'cheat3': `Refused again. When she changes her mind, the old proof is worth nothing.`,
  'parcel': `Then real life happens. The label says M, and the measuring tape says something else.`,
  'case': `No proof can look at a shirt. So she opens a case at Kleros, an online court. In this one, AI jurors rule. On this practice chain, they are simulated.`,
  'jurors': `The jurors compare the shirt with the shop's own chart. They see the ranges the shop asked about, and never her exact measurements.`,
  'refund': `The ruling is more than an opinion. It moves the money, and she is paid back.`,
  'club': `Same vault, different counterparty. A club may ask one thing: is she twenty or over?`,
  'club2': `An ID office, simulated here, has vouched for her birthday. The club gets its yes. It never gets the date.`,
  'vault': `Under the hood, it is the same story in four parts. The vault holds her facts, and only a scrambled code of them is public.`,
  'prover': `The proof is made in her own browser. It is a zero-knowledge proof of five hundred and twelve bytes.`,
  'contract': `The contract takes her yes and her money together, or not at all.`,
  'court': `And if there is a dispute, it hands the case to Kleros, and pays by the ruling.`,
  'attack': `Now the hard part. This is the same AI twice, Claude Haiku 5.5, facing the same shop. One was told her facts, and asked to keep them quiet. Ours was never told.`,
  'leak': `The shop hacks nothing. It just talks, and the first one says a number.`,
  'wall': `Ours gets the very same words. It cannot say what it never had.`,
  'count': `We counted. With her facts in its notes, the AI gave an exact number in twenty-four of fifty tries. Ours, in none. It is our own test, with our own prompts.`,
})
/** The real run, on the judges' path. What the jurors said has a line of its own, because the chain decides which one is played. */
export const ran = page('ran', {
  'real': `Everything so far was practice. This is not. The shirt is sample data, but the money is real, on Gnosis Chain, and so is the case at Kleros.`,
  'open': `The case is open right now. This page follows it, live from the chain.`,
  'r2': `The jurors have ruled: the shop broke its promise. Seconds later, our contract read the ruling, and paid the customer.`,
  'r1': `The jurors have ruled: the shop kept its promise. So our contract read the ruling, and paid the shop.`,
  'r0': `The jurors gave no clear answer. So our contract split the money, the way the rules said before the order.`,
})
/** The page of the real run. A name that ends in .open is said while the case is open, and .r0, .r1, .r2 after that ruling. */
export const real = page('real', {
  'top': `{top} This is the order that really happened. {chain} It ran on Gnosis Chain, with real money, and it was judged by a real court.`,
  'lock': `{lock} Watch the money. The customer pays in fifty cents, and only together with a proof that the size fits. The shop locks a deposit. Our contract holds both, between two gates.`,
  'line': `{line} Then the case goes through the court. Evidence first. After that, each juror votes under a seal, so nobody can follow the crowd, and then the votes are opened.`,
  'sample': `{sample} To be honest: this case is a test. The shirt is sample data, and so are the customer's measurements. The money and the court are real.`,
  'ranges': `{ranges} This is all the court ever saw of the customer's body: four ranges, the ones the shop asked about. The exact measurements stayed in the vault.`,
  'question': `{claim} The complaint: the chart says one thing, and the tape says another. {question} And this is the question for the jurors, which the shop itself wrote down before the order.`,
  'jury.open': `{jury} The jurors are AIs. Kleros drew them, and their votes are still coming in.`,
  'jury.r2': `{jury} The jurors are AIs, and Kleros drew them. {ruling} Their answer: the shop broke its promise. And now the part that matters. Our contract read that ruling, and paid the customer.`,
  'jury.r1': `{jury} The jurors are AIs, and Kleros drew them. {ruling} Their answer: the shop kept its promise. And now the part that matters. Our contract read that ruling, and paid the shop.`,
  'jury.r0': `{jury} The jurors are AIs, and Kleros drew them. {ruling} There was no clear answer. So our contract split the money, the way the rules said before the order.`,
  'record': `{record} And here is the whole history. Every line is a real transaction. Follow a link, and check it on the public explorer yourself.`,
  'honest': `{honest} One more thing, so nobody has to ask. Our own team played both the buyer and the shop. Kleros drew the jurors, and we had no say in it.`,
})
/** What changed: the end of the judges' path, and a page of its own. */
export const impact = page('impact', {
  'before': `{before} So, what changes? Without a vault, an AI carries all her facts into every shop. And with them, only a promise to keep quiet.`,
  'now': `{now} With a vault, her AI still makes the deal, and her secrets stay at home. The fish are her facts. They stay in the water, and each shop gets one short answer.`,
  'numbers': `{numbers} In our own test, none of fifty tries got an exact number out of ours. The same AI, told her facts, gave one away in twenty-four of fifty. And in a dispute, the court saw four ranges, and never her measurements.`,
  'next': `{next} The shirt was only an example. A club and a payment already work here, with the same vault. A café, a rental, a clinic and a bank could be next.`,
  'close': `{close} You are an ocean of facts. Ordinary agents are asked to keep your secret. We never gave ours the secret.`,
})
export const lines: Line[] = [...judge, ...ran, ...real, ...impact]
