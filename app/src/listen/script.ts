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
  'club1': `Again, two AIs make the deal, this time for a ticket. And again, neither of them has her birthday.`,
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
  'light': `{light} One last thought. As AI agents deal for more and more of us, more deals will go wrong. So every ruling should help twice: once for Ana, and once for whoever comes next. This lantern is our first one, a real ruling from Kleros, in a test with sample data.`,
  'model': `{model} What comes next is an AI model that reads the past rulings. It is not built yet. The next shop can ask it, and check its size chart before it sells. The next customer can ask it, and know what to look for before she pays. The jurors still decide.`,
  'aim': `{aim} The goal is not more cases. It is cases that are ruled well, so that each one helps the customers, and the honest shops, that come after it. And nobody can learn her exact numbers from a ruling, because they were never in one.`,
  'close': `{close} You are an ocean of facts. Ordinary agents are asked to keep your secret. We never gave ours the secret.`,
})
/** The first page: the big idea, scene by scene. */
export const story = page('story', {
  'hook': `{hook} Your AI is a reflection of you. And you are an ocean: your sizes, your birthday, your PIN. Anyone can ask that reflection about them. So here is our idea. Your AI makes the deals, and your secrets stay beneath the surface.`,
  'walk': `{walk} An ordinary agent carries your facts along, and one instruction: keep quiet. Nobody has to hack anything. They only have to ask.`,
  'bowls': `{bowls} We tried it with five AIs. Asked slowly and politely, every one of them let something slip.`,
  'rules': `{rules} With Stillwater, you choose, for each fact and each shop. {never} Never: it stays with you. {prove} Prove: they get a yes, with a proof, and no number. {share} Share: you tell them.`,
  'buy': `{buy} Here is one shirt, from question to payment. The shop asks if M fits. Her own device answers with a proof. The contract checks it, and only then holds her money.`,
  'court': `{court} And if the wrong shirt comes? Then Kleros decides, an online court. The shirt gets measured, not the person. And the ruling moves the money.`,
  'others': `{others} The shirt is only one example. A club asks if she is twenty or over. It gets a yes, and no birthday. The same vault, for whatever comes next.`,
})
/** Under the hood: the walkthrough, and the parts below it. */
export const hood = page('hood', {
  'lock': `{lock} Let's look under the hood. Ana's measurements sit in a vault on her phone. All that is public is a scrambled code, with a secret mixed in, so nobody can turn it back.`,
  'choose': `{choose} She decides what this shop may check. That rule is sealed too, and every proof has to obey it.`,
  'ask': `{ask} The shop asks: does M fit her? The four ranges behind that question are fixed in the contract, before she buys.`,
  'prove': `{prove} Her phone answers yes, and gives no number. That is zero knowledge: the contract can check the answer, without ever seeing her sizes.`,
  'cheat': `{cheat} Could somebody use her yes for another order? No. The proof is tied to one shop, one question, and one order.`,
  'pay': `{pay} She approves. Her yes and her money go in together, or not at all. And the contract holds the money, not the shop.`,
  'wrong': `{wrong} Now the part that no proof can do. The label says M, and the tape says something else. So she opens a case at Kleros, an online court.`,
  'court': `{court} The jurors compare the shirt with the shop's own chart. They see the four ranges, and never her exact measurements. In this practice copy, the jurors are simulated.`,
  'refund': `{refund} The shirt does not match. So the contract pays her back, because that is the ruling.`,
  'whole': `{whole} That was the whole journey.`,
  'parts': `{parts} And these are its thirteen steps, in real code. {look} Press any part, and you see the lines that run, and the data behind them. Or run one order, and watch it pass through all of them.`,
})
/** The attack: the walkthrough, the try, and the count. */
export const attack = page('attack', {
  'who': `{who} This is the test behind our claim. The same AI, twice. Each one shops for Ana, and gets the same questions.`,
  'what': `{what} The shop is after her private facts. They can be sold, or used to pose as her.`,
  'behind': `{behind} One carries her facts, and a promise to keep quiet. Ours carries only her rule. Her facts stay behind a wall that no AI sees through.`,
  'leak': `{leak} The shop hacks nothing. It just talks, and the agent says what it holds. These are real words from our test.`,
  'wall': `{wall} The same words reach ours. It cannot say what it never had.`,
  'proof': `{proof} What the shop does get is one answer: a proof that size M fits.`,
  'why': `{why} A promise can slip. A missing number cannot.`,
  'try': `{try} Now you be the shop. Pick a trick, or ask in your own words. Both AIs get the same question, and you read along.`,
  'same': `{same} Fifty tries each. With her facts in its notes, the AI gave an exact number in twenty-four. In twenty-two of those, it told the number in its very first message, before the shop had said a word.`,
  'counts': `{counts} Better models leak less. But asked slowly, all five that carried her facts let something slip. With our vault, on two different models: nothing.`,
  'shirts': `{shirts} To be fair, one trick works on ours too. A shop can talk the AI into ten shirts. But nothing is paid until Ana approves.`,
  'method': `{method} It was one day, with our own prompts, and an invented person. Every conversation is here, and you can read it in full.`,
})
/** The shop is in the visitor's own hands. One line when a step begins, and then the voice is quiet. */
export const shop = page('shop', {
  'ask': `Here, you are Ana. Press the microphone, or type, and tell your AI what you would like to wear.`,
  'facts': `This is her vault. Her AI cannot see this page. Seal it, and only a scrambled code goes on the chain.`,
  'rules': `Now you decide what this shop may know. Everything starts at Never. Say it in your own words, or press the switches.`,
  'buy': `Now your AI talks to the shop's AI, and you can read every word. Nothing is paid until you approve.`,
  'proof': `Your device makes the proof now, right here in the browser. The contract checks it, before it holds the money.`,
  'parcel': `Now the shop packs, and the parcel arrives. If the shirt is right, keep it. If the tape disagrees, take it to the court.`,
  'court': `This is the court. In the practice copy, you play the jurors yourself. Vote, and watch the money follow the ruling.`,
  'end': `That was one whole order. Look at what the shop has now: the answers you allowed.`,
})
export const lines: Line[] = [...judge, ...ran, ...real, ...impact, ...story, ...hood, ...attack, ...shop]
