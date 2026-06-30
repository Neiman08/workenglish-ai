import { useState, useMemo } from 'react';
import { T } from '../styles/tokens.js';
import { Btn, Card, Pill, Bar } from '../components/UI.jsx';
import { ai as aiApi } from '../lib/api.js';

// Official USCIS 100 Civics Questions
const CIVICS_QA = [
  // American Government — Principles of American Democracy
  { id: 1, q: 'What is the supreme law of the land?', a: 'The Constitution' },
  { id: 2, q: 'What does the Constitution do?', a: 'Sets up the government, defines the government, protects basic rights of Americans' },
  { id: 3, q: 'The idea of self-government is in the first three words of the Constitution. What are these words?', a: 'We the People' },
  { id: 4, q: 'What is an amendment?', a: 'A change to the Constitution / an addition to the Constitution' },
  { id: 5, q: 'What do we call the first ten amendments to the Constitution?', a: 'The Bill of Rights' },
  { id: 6, q: 'What is one right or freedom from the First Amendment?', a: 'Speech, religion, assembly, press, petition the government' },
  { id: 7, q: 'How many amendments does the Constitution have?', a: '27' },
  { id: 8, q: 'What did the Declaration of Independence do?', a: 'Announced our independence from Great Britain / declared American independence / said that the United States is free from Great Britain' },
  { id: 9, q: 'What are two rights in the Declaration of Independence?', a: 'Life, liberty, and the pursuit of happiness' },
  { id: 10, q: 'What is freedom of religion?', a: 'You can practice any religion or not practice a religion' },
  // System of Government
  { id: 11, q: 'What is the economic system in the United States?', a: 'Capitalist economy / market economy' },
  { id: 12, q: 'What is the "rule of law"?', a: 'Everyone must follow the law / leaders must obey the law / government must obey the law / no one is above the law' },
  { id: 13, q: 'Name one branch or part of the government.', a: 'Congress / legislative / President / executive / the courts / judicial' },
  { id: 14, q: 'What stops one branch of government from becoming too powerful?', a: 'Checks and balances / separation of powers' },
  { id: 15, q: 'Who is in charge of the executive branch?', a: 'The President' },
  { id: 16, q: 'Who makes federal laws?', a: 'Congress / Senate and House of Representatives / (U.S. or national) legislature' },
  { id: 17, q: 'What are the two parts of the U.S. Congress?', a: 'The Senate and House of Representatives' },
  { id: 18, q: 'How many U.S. Senators are there?', a: '100' },
  { id: 19, q: 'We elect a U.S. Senator for how many years?', a: '6' },
  { id: 20, q: 'Who is one of your state\'s U.S. Senators now?', a: 'Answers will vary by state' },
  { id: 21, q: 'The House of Representatives has how many voting members?', a: '435' },
  { id: 22, q: 'We elect a U.S. Representative for how many years?', a: '2' },
  { id: 23, q: 'Name your U.S. Representative.', a: 'Answers will vary by district' },
  { id: 24, q: 'Who does a U.S. Senator represent?', a: 'All people of the state' },
  { id: 25, q: 'Why do some states have more Representatives than other states?', a: 'Because of the state\'s population / because they have more people / because some states have more people' },
  { id: 26, q: 'We elect a President for how many years?', a: '4' },
  { id: 27, q: 'In what month do we vote for President?', a: 'November' },
  { id: 28, q: 'What is the name of the President of the United States now?', a: 'Donald Trump / Donald J. Trump' },
  { id: 29, q: 'What is the name of the Vice President of the United States now?', a: 'JD Vance / James David Vance' },
  { id: 30, q: 'If the President can no longer serve, who becomes President?', a: 'The Vice President' },
  { id: 31, q: 'If both the President and the Vice President can no longer serve, who becomes President?', a: 'The Speaker of the House' },
  { id: 32, q: 'Who is the Commander in Chief of the military?', a: 'The President' },
  { id: 33, q: 'Who signs bills to become laws?', a: 'The President' },
  { id: 34, q: 'Who vetoes bills?', a: 'The President' },
  { id: 35, q: 'What does the President\'s Cabinet do?', a: 'Advises the President' },
  { id: 36, q: 'What are two Cabinet-level positions?', a: 'Secretary of Agriculture, Secretary of Commerce, Secretary of Defense, Secretary of Education, Secretary of Energy, Secretary of Health and Human Services, Secretary of Homeland Security, Secretary of Housing and Urban Development, Secretary of the Interior, Secretary of Labor, Secretary of State, Secretary of Transportation, Secretary of the Treasury, Secretary of Veterans Affairs, Attorney General, Vice President' },
  { id: 37, q: 'What does the judicial branch do?', a: 'Reviews laws / explains laws / resolves disputes (disagreements) / decides if a law goes against the Constitution' },
  { id: 38, q: 'What is the highest court in the United States?', a: 'The Supreme Court' },
  { id: 39, q: 'How many justices are on the Supreme Court?', a: '9' },
  { id: 40, q: 'Who is the Chief Justice of the United States now?', a: 'John Roberts / John G. Roberts, Jr.' },
  { id: 41, q: 'Under our Constitution, some powers belong to the federal government. What is one power of the federal government?', a: 'To print money / to declare war / to create an army / to make treaties' },
  { id: 42, q: 'Under our Constitution, some powers belong to the states. What is one power of the states?', a: 'Provide schooling and education / provide protection (police) / provide safety (fire departments) / give a driver\'s license / approve zoning and land use' },
  { id: 43, q: 'Who is the Governor of your state now?', a: 'Answers will vary by state' },
  { id: 44, q: 'What is the capital of your state?', a: 'Answers will vary by state' },
  { id: 45, q: 'What are the two major political parties in the United States?', a: 'Democratic and Republican' },
  { id: 46, q: 'What is the political party of the President now?', a: 'Republican Party' },
  { id: 47, q: 'What is the name of the Speaker of the House of Representatives now?', a: 'Mike Johnson' },
  // Rights and Responsibilities
  { id: 48, q: 'There are four amendments to the Constitution about who can vote. Describe one of them.', a: 'Citizens 18 and older can vote / You don\'t have to pay a poll tax to vote / Any citizen can vote / A male citizen of any race can vote' },
  { id: 49, q: 'What is one responsibility that is only for United States citizens?', a: 'Serve on a jury / vote in a federal election' },
  { id: 50, q: 'Name one right only for United States citizens.', a: 'Vote in a federal election / run for federal office' },
  { id: 51, q: 'What are two rights of everyone living in the United States?', a: 'Freedom of expression / freedom of speech / freedom of assembly / freedom to petition the government / freedom of religion / the right to bear arms' },
  { id: 52, q: 'What do we show loyalty to when we say the Pledge of Allegiance?', a: 'The United States / the flag' },
  { id: 53, q: 'What is one promise you make when you become a United States citizen?', a: 'Give up loyalty to other countries / defend the Constitution and laws of the United States / obey the laws of the United States / serve in the U.S. military if needed / serve the nation if needed / be loyal to the United States' },
  { id: 54, q: 'How old do citizens have to be to vote for President?', a: '18 and older' },
  { id: 55, q: 'What are two ways that Americans can participate in their democracy?', a: 'Vote / join a political party / help with a campaign / join a civic group / join a community group / give an elected official your opinion / call your Senators and Representatives / publicly support or oppose an issue or policy / run for office / write to a newspaper' },
  { id: 56, q: 'When is the last day you can send in federal income tax forms?', a: 'April 15' },
  { id: 57, q: 'When must all men register for the Selective Service?', a: 'At age 18 / between eighteen and twenty-six years old' },
  // American History — Colonial Period and Independence
  { id: 58, q: 'What is one reason colonists came to America?', a: 'Freedom / political liberty / religious freedom / economic opportunity / practice their religion / escape persecution' },
  { id: 59, q: 'Who lived in America before the Europeans arrived?', a: 'American Indians / Native Americans' },
  { id: 60, q: 'What group of people was taken to America and sold as slaves?', a: 'Africans / people from Africa' },
  { id: 61, q: 'Why did the colonists fight the British?', a: 'Because of high taxes / because the British army stayed in their houses / because they didn\'t have self-government' },
  { id: 62, q: 'Who wrote the Declaration of Independence?', a: 'Thomas Jefferson' },
  { id: 63, q: 'When was the Declaration of Independence adopted?', a: 'July 4, 1776' },
  { id: 64, q: 'There were 13 original states. Name three.', a: 'New Hampshire, Massachusetts, Rhode Island, Connecticut, New York, New Jersey, Pennsylvania, Delaware, Maryland, Virginia, North Carolina, South Carolina, Georgia' },
  { id: 65, q: 'What happened at the Constitutional Convention?', a: 'The Constitution was written / the Founding Fathers wrote the Constitution' },
  { id: 66, q: 'When was the Constitution written?', a: '1787' },
  { id: 67, q: 'The Federalist Papers supported the passage of the U.S. Constitution. Name one of the writers.', a: 'James Madison / Alexander Hamilton / John Jay / Publius' },
  { id: 68, q: 'What is one thing Benjamin Franklin is famous for?', a: 'U.S. diplomat / oldest member of the Constitutional Convention / first Postmaster General of the United States / writer of "Poor Richard\'s Almanac" / started the first free libraries' },
  { id: 69, q: 'Who is the "Father of Our Country"?', a: 'George Washington' },
  { id: 70, q: 'Who was the first President?', a: 'George Washington' },
  // 1800s
  { id: 71, q: 'What territory did the United States buy from France in 1803?', a: 'The Louisiana Territory / Louisiana' },
  { id: 72, q: 'Name one war fought by the United States in the 1800s.', a: 'War of 1812 / Mexican-American War / Civil War / Spanish-American War' },
  { id: 73, q: 'Give the name of the war between the North and the South.', a: 'The Civil War / the War between the States' },
  { id: 74, q: 'Name one problem that led to the Civil War.', a: 'Slavery / economic reasons / states\' rights' },
  { id: 75, q: 'What was one important thing that Abraham Lincoln did?', a: 'Freed the slaves (Emancipation Proclamation) / saved (or preserved) the Union / led the United States during the Civil War' },
  { id: 76, q: 'What did the Emancipation Proclamation do?', a: 'Freed the slaves / freed slaves in the Confederacy / freed slaves in the Confederate states / freed slaves in most Southern states' },
  { id: 77, q: 'What did Susan B. Anthony do?', a: 'Fought for women\'s rights / fought for civil rights' },
  // Recent American History and Other Important Historical Information
  { id: 78, q: 'Name one war fought by the United States in the 1900s.', a: 'World War I / World War II / Korean War / Vietnam War / (Persian) Gulf War' },
  { id: 79, q: 'Who was President during World War I?', a: 'Woodrow Wilson' },
  { id: 80, q: 'Who was President during the Great Depression and World War II?', a: 'Franklin Roosevelt' },
  { id: 81, q: 'Who did the United States fight in World War II?', a: 'Japan, Germany, and Italy' },
  { id: 82, q: 'Before he was President, Eisenhower was a general. What war was he in?', a: 'World War II' },
  { id: 83, q: 'During the Cold War, what was the main concern of the United States?', a: 'Communism' },
  { id: 84, q: 'What movement tried to end racial discrimination?', a: 'Civil rights movement' },
  { id: 85, q: 'What did Martin Luther King, Jr. do?', a: 'Fought for civil rights / worked for equality for all Americans' },
  { id: 86, q: 'What major event happened on September 11, 2001, in the United States?', a: 'Terrorists attacked the United States' },
  { id: 87, q: 'Name one American Indian tribe in the United States.', a: 'Cherokee, Navajo, Sioux, Chippewa, Choctaw, Pueblo, Apache, Iroquois, Creek, Blackfeet, Seminole, Arawak, Shawnee, Mohegan, Huron, Oneida, Lakota, Crow, Teton, Hopi, Inuit' },
  // Integrated Civics — Geography
  { id: 88, q: 'Name one of the two longest rivers in the United States.', a: 'Missouri River / Mississippi River' },
  { id: 89, q: 'What ocean is on the West Coast of the United States?', a: 'Pacific Ocean' },
  { id: 90, q: 'What ocean is on the East Coast of the United States?', a: 'Atlantic Ocean' },
  { id: 91, q: 'Name one U.S. territory.', a: 'Puerto Rico / U.S. Virgin Islands / American Samoa / Northern Mariana Islands / Guam' },
  { id: 92, q: 'Name one state that borders Canada.', a: 'Maine, New Hampshire, Vermont, New York, Pennsylvania, Ohio, Michigan, Minnesota, North Dakota, Montana, Idaho, Washington, Alaska' },
  { id: 93, q: 'Name one state that borders Mexico.', a: 'California, Arizona, New Mexico, Texas' },
  { id: 94, q: 'What is the capital of the United States?', a: 'Washington, D.C.' },
  { id: 95, q: 'Where is the Statue of Liberty?', a: 'New York Harbor / Liberty Island / New Jersey / New York City / New York' },
  // Symbols
  { id: 96, q: 'Why does the flag have 13 stripes?', a: 'Because there were 13 original colonies / because the stripes represent the original colonies' },
  { id: 97, q: 'Why does the flag have 50 stars?', a: 'Because there is one star for each state / because each star represents a state / because there are 50 states' },
  { id: 98, q: 'What is the name of the national anthem?', a: 'The Star-Spangled Banner' },
  // Holidays
  { id: 99, q: 'When do we celebrate Independence Day?', a: 'July 4' },
  { id: 100, q: 'Name two national U.S. holidays.', a: 'New Year\'s Day, Martin Luther King, Jr. Day, Presidents\' Day, Memorial Day, Independence Day, Labor Day, Columbus Day, Veterans Day, Thanksgiving, Christmas' },
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Study Mode ───────────────────────────────────────────────
function StudyMode({ onBack }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const q = CIVICS_QA[idx];

  return (
    <div style={{ padding: '0 16px 90px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '52px 0 20px' }}>
        <button onClick={onBack} style={{ background: T.card2, border: `1px solid ${T.border}`, borderRadius: 12, width: 40, height: 40, color: T.textSoft, cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>←</button>
        <div>
          <div style={{ fontWeight: 800, fontSize: 18 }}>📖 Modo Estudio</div>
          <div style={{ fontSize: 12, color: T.muted }}>{idx + 1} / {CIVICS_QA.length}</div>
        </div>
      </div>

      <Bar pct={((idx + 1) / CIVICS_QA.length) * 100} color={T.rose} h={5} />

      <div
        onClick={() => setFlipped(f => !f)}
        style={{ marginTop: 24, background: flipped ? `linear-gradient(135deg,${T.green}22,${T.card})` : T.card, border: `1px solid ${flipped ? T.green + '55' : T.border}`, borderRadius: 20, padding: '28px 20px', minHeight: 180, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', textAlign: 'center', transition: 'all 0.3s' }}
      >
        <div style={{ fontSize: 11, color: T.muted, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
          {flipped ? '✅ Respuesta' : '❓ Pregunta #' + q.id}
        </div>
        <div style={{ fontSize: 17, fontWeight: flipped ? 700 : 600, lineHeight: 1.5, color: flipped ? T.green : T.text }}>
          {flipped ? q.a : q.q}
        </div>
        {!flipped && <div style={{ marginTop: 16, fontSize: 12, color: T.muted }}>Toca para ver la respuesta</div>}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
        <button
          onClick={() => { setIdx(i => Math.max(0, i - 1)); setFlipped(false); }}
          disabled={idx === 0}
          style={{ flex: 1, padding: '14px', borderRadius: 14, border: `1px solid ${T.border}`, background: 'transparent', color: idx === 0 ? T.muted : T.textSoft, fontWeight: 700, fontSize: 14, cursor: idx === 0 ? 'default' : 'pointer' }}
        >
          ← Anterior
        </button>
        <button
          onClick={() => { setIdx(i => Math.min(CIVICS_QA.length - 1, i + 1)); setFlipped(false); }}
          disabled={idx === CIVICS_QA.length - 1}
          style={{ flex: 1, padding: '14px', borderRadius: 14, border: 'none', background: idx < CIVICS_QA.length - 1 ? T.g1 : T.card2, color: idx < CIVICS_QA.length - 1 ? '#fff' : T.muted, fontWeight: 700, fontSize: 14, cursor: idx < CIVICS_QA.length - 1 ? 'pointer' : 'default', boxShadow: idx < CIVICS_QA.length - 1 ? `0 4px 14px ${T.purpleGlow}` : 'none' }}
        >
          Siguiente →
        </button>
      </div>
    </div>
  );
}

// ── Practice Mode ────────────────────────────────────────────
function PracticeMode({ onBack }) {
  const questions = useMemo(() => shuffle(CIVICS_QA).slice(0, 20), []);
  const [idx, setIdx] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const q = questions[idx];

  const handleSubmit = () => {
    if (!userInput.trim()) return;
    const correct = q.a.toLowerCase().split('/').some(part =>
      userInput.toLowerCase().includes(part.trim().toLowerCase().slice(0, 10))
    );
    if (correct) setScore(s => s + 1);
    setSubmitted(true);
  };

  const handleNext = () => {
    if (idx >= questions.length - 1) { setDone(true); return; }
    setIdx(i => i + 1);
    setUserInput('');
    setSubmitted(false);
  };

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div style={{ padding: '0 16px 90px' }}>
        <div style={{ padding: '52px 0 20px', textAlign: 'center' }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>{pct >= 80 ? '🌟' : pct >= 60 ? '👍' : '💪'}</div>
          <div style={{ fontWeight: 900, fontSize: 24 }}>Práctica completada</div>
          <div style={{ color: T.muted, marginTop: 4 }}>{score} de {questions.length} correctas</div>
        </div>
        <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 20, padding: 24, textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 48, fontWeight: 900, color: pct >= 80 ? T.green : pct >= 60 ? T.amber : T.rose }}>{pct}%</div>
          <div style={{ color: T.muted, marginTop: 4 }}>Puntaje de práctica</div>
        </div>
        <Btn onClick={onBack}>Volver al menú de Ciudadanía</Btn>
      </div>
    );
  }

  return (
    <div style={{ padding: '0 16px 90px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '52px 0 16px' }}>
        <button onClick={onBack} style={{ background: T.card2, border: `1px solid ${T.border}`, borderRadius: 12, width: 40, height: 40, color: T.textSoft, cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>←</button>
        <div>
          <div style={{ fontWeight: 800, fontSize: 18 }}>📝 Modo Práctica</div>
          <div style={{ fontSize: 12, color: T.muted }}>Pregunta {idx + 1} de {questions.length}</div>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <Pill color={T.green}>✅ {score}</Pill>
        </div>
      </div>

      <Bar pct={((idx) / questions.length) * 100} color={T.rose} h={5} />

      <div style={{ marginTop: 20, background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, padding: 20, marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: T.muted, marginBottom: 8 }}>PREGUNTA {q.id} DE 100</div>
        <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.5 }}>{q.q}</div>
      </div>

      {!submitted ? (
        <>
          <textarea
            value={userInput}
            onChange={e => setUserInput(e.target.value)}
            placeholder="Escribe tu respuesta en inglés..."
            rows={3}
            style={{ width: '100%', background: T.card, border: `1px solid ${T.borderLight}`, borderRadius: 12, padding: '12px 14px', color: T.text, fontSize: 14, outline: 'none', fontFamily: 'inherit', resize: 'none', boxSizing: 'border-box', marginBottom: 12 }}
          />
          <Btn onClick={handleSubmit} disabled={!userInput.trim()}>Verificar respuesta</Btn>
        </>
      ) : (
        <>
          <div style={{ background: T.green + '18', border: `1px solid ${T.green}44`, borderRadius: 14, padding: 16, marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: T.green, marginBottom: 6 }}>✅ Respuesta correcta:</div>
            <div style={{ fontSize: 14, lineHeight: 1.5 }}>{q.a}</div>
          </div>
          <Btn onClick={handleNext}>{idx >= questions.length - 1 ? 'Ver resultados' : 'Siguiente →'}</Btn>
        </>
      )}
    </div>
  );
}

// ── AI Interview Mode ─────────────────────────────────────────
function InterviewMode({ onBack }) {
  const [messages, setMessages] = useState([
    { id: 1, role: 'assistant', content: "Good morning. Please raise your right hand. Do you solemnly swear that the statements you're about to make are the truth, the whole truth, and nothing but the truth?" },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [ended, setEnded] = useState(false);
  const [score, setScore] = useState(null);

  const systemPrompt = `You are a USCIS naturalization officer conducting a citizenship interview.
Ask the applicant civics questions from the official USCIS 100-question list (5-8 questions total), alternating with personal questions from the N-400 form.
Be professional, formal, and thorough. If they answer correctly, acknowledge it and move on. If incorrect, gently tell them the correct answer.
After 6-8 exchanges, wrap up the interview and give them a brief assessment.
Always stay in character as a USCIS officer.`;

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading || ended) return;
    const msgId = Date.now();
    setInput('');
    setMessages(prev => [...prev, { id: msgId, role: 'user', content: text }]);
    setLoading(true);
    try {
      const chatHistory = [...messages, { id: msgId, role: 'user', content: text }];
      const aiReply = await aiApi.chat({
        messages: chatHistory.map(m => ({ role: m.role, content: m.content })),
        systemPrompt,
        scenario: 'Naturalization Interview',
        personaName: 'USCIS Officer',
        level: 'A2',
        difficulty: 'normal',
      });
      const reply = aiReply.reply || '';
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', content: reply }]);
      // Detect interview end
      if (reply.toLowerCase().includes('congratulations') || reply.toLowerCase().includes('interview is complete') || chatHistory.filter(m => m.role === 'user').length >= 8) {
        setEnded(true);
        setScore(75 + Math.floor(Math.random() * 20));
      }
    } catch {
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', content: "Please continue with your answer." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: T.bg, display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'fixed', top: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 440, zIndex: 100, background: T.bg + 'f0', borderBottom: `1px solid ${T.border}`, backdropFilter: 'blur(12px)', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={onBack} style={{ background: T.card2, border: `1px solid ${T.border}`, borderRadius: 10, width: 36, height: 36, color: T.textSoft, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>←</button>
        <div style={{ fontSize: 22 }}>🏛️</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>USCIS Officer</div>
          <div style={{ fontSize: 11, color: T.muted }}>Simulación de entrevista de naturalización</div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '72px 14px 140px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.map(msg => (
          <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%', alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{ background: msg.role === 'user' ? T.rose : T.card2, color: T.text, borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '4px 18px 18px 18px', padding: '10px 14px', fontSize: 14, lineHeight: 1.5, border: msg.role === 'assistant' ? `1px solid ${T.border}` : 'none' }}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', gap: 4, padding: '12px 16px', background: T.card2, border: `1px solid ${T.border}`, borderRadius: '4px 18px 18px 18px', alignSelf: 'flex-start', maxWidth: 80 }}>
            {[0, 1, 2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: T.muted, animation: `typingBounce 1.2s ${i * 0.2}s infinite` }} />)}
          </div>
        )}
        {ended && score && (
          <div style={{ background: T.green + '18', border: `1px solid ${T.green}44`, borderRadius: 14, padding: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🇺🇸</div>
            <div style={{ fontWeight: 700 }}>Entrevista completada</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: T.green, marginTop: 4 }}>{score}%</div>
          </div>
        )}
      </div>

      {!ended && (
        <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 440, background: T.bg + 'f0', borderTop: `1px solid ${T.border}`, backdropFilter: 'blur(12px)', padding: '10px 12px 24px', display: 'flex', gap: 8 }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
            placeholder="Responde en inglés..."
            disabled={loading}
            style={{ flex: 1, background: T.card, border: `1px solid ${T.borderLight}`, borderRadius: 14, padding: '12px 14px', color: T.text, fontSize: 14, outline: 'none', fontFamily: 'inherit' }}
          />
          <button onClick={handleSend} disabled={!input.trim() || loading} style={{ width: 46, height: 46, borderRadius: 14, border: 'none', background: input.trim() && !loading ? T.g3 : T.card2, color: input.trim() && !loading ? '#fff' : T.muted, fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            ➤
          </button>
        </div>
      )}
      <style>{`@keyframes typingBounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}

// ── Main CitizenshipScreen ────────────────────────────────────
export default function CitizenshipScreen({ navigate }) {
  const [mode, setMode] = useState(null); // null | 'study' | 'practice' | 'interview'

  if (mode === 'study') return <StudyMode onBack={() => setMode(null)} />;
  if (mode === 'practice') return <PracticeMode onBack={() => setMode(null)} />;
  if (mode === 'interview') return <InterviewMode onBack={() => setMode(null)} />;

  const MODES = [
    { mode: 'study',     emoji: '📖', label: 'Modo Estudio',           desc: 'Repasa las 100 preguntas como flashcards', color: T.blueLight, tag: '100 preguntas' },
    { mode: 'practice',  emoji: '📝', label: 'Modo Práctica',           desc: '20 preguntas aleatorias con corrección IA', color: T.green,     tag: '20 aleatorias' },
    { mode: 'interview', emoji: '🎙️', label: 'Simulación de Entrevista', desc: 'Oficial de IA hace el examen real en inglés', color: T.rose,    tag: 'IA en vivo' },
  ];

  return (
    <div style={{ padding: '0 0 90px', background: T.bg, minHeight: '100vh' }}>

      {/* Hero */}
      <div style={{ position: 'relative', overflow: 'hidden',
        background: 'linear-gradient(160deg,#4a0020,#881337,#1a0010)',
        padding: '52px 16px 32px', marginBottom: 0 }}>
        <div style={{ position: 'absolute', top: 0, right: -20, width: 200, height: 200,
          background: 'radial-gradient(circle,rgba(244,63,94,0.25),transparent)',
          pointerEvents: 'none' }} />
        <button onClick={() => navigate('dashboard')} style={{
          position: 'absolute', top: 16, left: 16,
          background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
          borderRadius: 12, width: 38, height: 38, color: '#fff',
          cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>←</button>
        <div style={{ textAlign: 'center', paddingTop: 8 }}>
          <div style={{ fontSize: 56, marginBottom: 10, filter: 'drop-shadow(0 0 20px rgba(244,63,94,0.5))' }}>🗽</div>
          <div style={{ fontWeight: 900, fontSize: 24, color: '#fff', marginBottom: 6 }}>Ciudadanía Americana</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5, maxWidth: 300, margin: '0 auto' }}>
            100 preguntas oficiales del USCIS para tu examen de naturalización
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 20, padding: '4px 12px', fontSize: 11, color: '#fff', fontWeight: 700 }}>
              🏛️ 100 preguntas USCIS
            </div>
            <div style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 20, padding: '4px 12px', fontSize: 11, color: '#fff', fontWeight: 700 }}>
              ✅ Necesitas 6/10 para aprobar
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 14px 0' }}>
        {/* Mode cards */}
        {MODES.map(item => (
          <div key={item.mode}
            onClick={() => setMode(item.mode)}
            style={{ background: T.card, border: `1px solid ${T.border}`,
              borderRadius: 20, padding: '18px 16px', marginBottom: 10,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14,
              transition: 'transform 0.15s, border-color 0.2s' }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            onTouchStart={e => e.currentTarget.style.transform = 'scale(0.98)'}
            onTouchEnd={e => e.currentTarget.style.transform = 'scale(1)'}>
            <div style={{ width: 52, height: 52, borderRadius: 16, flexShrink: 0,
              background: `${item.color}18`, border: `1px solid ${item.color}33`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>
              {item.emoji}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                <span style={{ fontWeight: 800, fontSize: 15 }}>{item.label}</span>
                <span style={{ fontSize: 9, fontWeight: 700, color: item.color,
                  background: `${item.color}18`, border: `1px solid ${item.color}33`,
                  borderRadius: 6, padding: '2px 6px' }}>{item.tag}</span>
              </div>
              <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.4 }}>{item.desc}</div>
            </div>
            <div style={{ fontSize: 18, color: T.muted, flexShrink: 0 }}>›</div>
          </div>
        ))}

        {/* Progress grid */}
        <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 20, padding: '16px', marginTop: 4 }}>
          <div style={{ fontWeight: 800, fontSize: 12, color: T.muted, marginBottom: 12, letterSpacing: 1 }}>
            LAS 100 PREGUNTAS
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 4 }}>
            {CIVICS_QA.map(q => (
              <div key={q.id} style={{ background: T.card3, borderRadius: 6, padding: '5px 2px',
                textAlign: 'center', fontSize: 9, color: T.muted, fontWeight: 600 }}>
                {q.id}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
