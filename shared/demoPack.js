// shared/demoPack.js

export const QUESTION_CATEGORIES = [
  'Cultură generală',
  'Geografie',
  'Istorie',
  'Știință',
  'Cultură & Arte',
  'Sport',
  'Tehnologie'
];

export const RECOMMENDED_MIN_MCQ = 15;
export const RECOMMENDED_MIN_RAPID = 8;

export const DEMO_PACK = {
  id: 'demo-pack-ro-v1',
  name: 'Pachet Demo România & Cultură Generală',
  description: 'Set preîncărcat gata de joc: 30 întrebări Grilă și 18 întrebări Rapide.',
  isBuiltIn: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
  mcq: [
    {
      id: 'demo-mcq-01',
      prompt: 'Care este cel mai înalt vârf muntos din România?',
      options: ['Vârful Omu', 'Vârful Moldoveanu', 'Vârful Negoiu', 'Vârful Parângul Mare'],
      correctIndex: 1,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-02',
      prompt: 'În ce an a avut loc Marea Unire de la Alba Iulia?',
      options: ['1859', '1877', '1918', '1920'],
      correctIndex: 2,
      category: 'Istorie'
    },
    {
      id: 'demo-mcq-03',
      prompt: 'Ce planetă din Sistemul Solar este cunoscută drept „Planeta Roșie”?',
      options: ['Venus', 'Marte', 'Jupiter', 'Mercur'],
      correctIndex: 1,
      category: 'Știință'
    },
    {
      id: 'demo-mcq-04',
      prompt: 'Cine a scris romanul „Ion”?',
      options: ['Mihail Sadoveanu', 'Camil Petrescu', 'Liviu Rebreanu', 'George Călinescu'],
      correctIndex: 2,
      category: 'Cultură & Arte'
    },
    {
      id: 'demo-mcq-05',
      prompt: 'Care este simbolul chimic al aurului?',
      options: ['Ag', 'Au', 'Fe', 'Cu'],
      correctIndex: 1,
      category: 'Știință'
    },
    {
      id: 'demo-mcq-06',
      prompt: 'Ce fluviu traversează orașul Budapesta?',
      options: ['Rinul', 'Elba', 'Dunărea', 'Vistula'],
      correctIndex: 2,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-07',
      prompt: 'Cine a pictat celebra lucrare „Noapte înstelată”?',
      options: ['Claude Monet', 'Pablo Picasso', 'Vincent van Gogh', 'Salvador Dalí'],
      correctIndex: 2,
      category: 'Cultură & Arte'
    },
    {
      id: 'demo-mcq-08',
      prompt: 'Care este capitala Japoniei?',
      options: ['Kyoto', 'Osaka', 'Tokyo', 'Yokohama'],
      correctIndex: 2,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-09',
      prompt: 'Ce echipă de fotbal din România a câștigat Cupa Campionilor Europeni în 1986?',
      options: ['Dinamo București', 'Steaua București', 'Universitatea Craiova', 'Rapid București'],
      correctIndex: 1,
      category: 'Sport'
    },
    {
      id: 'demo-mcq-10',
      prompt: 'Ce gaz reprezintă aproximativ 78% din atmosfera Pământului?',
      options: ['Oxigenul', 'Dioxidul de carbon', 'Azotul', 'Argonul'],
      correctIndex: 2,
      category: 'Știință'
    },
    {
      id: 'demo-mcq-11',
      prompt: 'În ce județ se află Cetatea de Scaun a Sucevei?',
      options: ['Botoșani', 'Iași', 'Neamț', 'Suceava'],
      correctIndex: 3,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-12',
      prompt: 'Cine a formulat teoria relativității generale?',
      options: ['Isaac Newton', 'Nikola Tesla', 'Albert Einstein', 'Niels Bohr'],
      correctIndex: 2,
      category: 'Știință'
    },
    {
      id: 'demo-mcq-13',
      prompt: 'Care este cel mai mare ocean de pe Pământ?',
      options: ['Oceanul Atlantic', 'Oceanul Indian', 'Oceanul Pacific', 'Oceanul Arctic'],
      correctIndex: 2,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-14',
      prompt: 'Ce instrument muzical are în mod standard 88 de clape?',
      options: ['Acordeonul', 'Pianul', 'Clavecinul', 'Sintetizatorul mini'],
      correctIndex: 1,
      category: 'Cultură & Arte'
    },
    {
      id: 'demo-mcq-15',
      prompt: 'Cine a fost primul domnitor al Principatelor Unite ale Moldovei și Țării Românești?',
      options: ['Carol I', 'Alexandru Ioan Cuza', 'Mihai Viteazul', 'Vlad Țepeș'],
      correctIndex: 1,
      category: 'Istorie'
    },
    {
      id: 'demo-mcq-16',
      prompt: 'Ce organ al corpului uman produce hormonul insulină?',
      options: ['Ficatul', 'Pancreasul', 'Rinichiul', 'Splina'],
      correctIndex: 1,
      category: 'Știință'
    },
    {
      id: 'demo-mcq-17',
      prompt: 'Care dintre următoarele țări NU are ieșire la Marea Neagră?',
      options: ['Bulgaria', 'Georgia', 'Serbia', 'Turcia'],
      correctIndex: 2,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-18',
      prompt: 'În ce oraș italian se află Colosseumul?',
      options: ['Milano', 'Florența', 'Veneția', 'Roma'],
      correctIndex: 3,
      category: 'Cultură generală'
    },
    {
      id: 'demo-mcq-19',
      prompt: 'Ce sculptor român a realizat „Coloana Infinitului” de la Târgu Jiu?',
      options: ['Ion Jalea', 'Constantin Brâncuși', 'Dimitrie Paciurea', 'Cornel Medrea'],
      correctIndex: 1,
      category: 'Cultură & Arte'
    },
    {
      id: 'demo-mcq-20',
      prompt: 'Câte minute durează o repriză regulamentară într-un meci oficial de fotbal seniori?',
      options: ['30 de minute', '40 de minute', '45 de minute', '50 de minute'],
      correctIndex: 2,
      category: 'Sport'
    },
    {
      id: 'demo-mcq-21',
      prompt: 'Care este cel mai lung râu care curge integral pe teritoriul României?',
      options: ['Mureșul', 'Oltul', 'Prutul', 'Siretul'],
      correctIndex: 1,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-22',
      prompt: 'Ce limbaj de programare a fost creat de Guido van Rossum?',
      options: ['Java', 'Python', 'C++', 'Ruby'],
      correctIndex: 1,
      category: 'Tehnologie'
    },
    {
      id: 'demo-mcq-23',
      prompt: 'Pe ce continent se află deșertul Atacama?',
      options: ['Africa', 'Asia', 'Australia', 'America de Sud'],
      correctIndex: 3,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-24',
      prompt: 'Ce vitamină este sintetizată în piele sub acțiunea razelor ultraviolete ale soarelui?',
      options: ['Vitamina A', 'Vitamina B12', 'Vitamina C', 'Vitamina D'],
      correctIndex: 3,
      category: 'Știință'
    },
    {
      id: 'demo-mcq-25',
      prompt: 'Cine a compus cele două „Rapsodii Române”?',
      options: ['Ciprian Porumbescu', 'George Enescu', 'Dinu Lipatti', 'Paul Constantinescu'],
      correctIndex: 1,
      category: 'Cultură & Arte'
    },
    {
      id: 'demo-mcq-26',
      prompt: 'Care este cea mai mare insulă din lume (neincluzând continentele)?',
      options: ['Madagascar', 'Borneo', 'Groenlanda', 'Noua Guinee'],
      correctIndex: 2,
      category: 'Geografie'
    },
    {
      id: 'demo-mcq-27',
      prompt: 'Ce metal este lichid la temperatura camerei (20°C)?',
      options: ['Plumbul', 'Mercurul', 'Zincul', 'Aluminiul'],
      correctIndex: 1,
      category: 'Știință'
    },
    {
      id: 'demo-mcq-28',
      prompt: 'În ce oraș au avut loc Jocurile Olimpice de vară din anul 2024?',
      options: ['Londra', 'Tokyo', 'Paris', 'Los Angeles'],
      correctIndex: 2,
      category: 'Sport'
    },
    {
      id: 'demo-mcq-29',
      prompt: 'Ce scriitor român este autorul basmului „Povestea lui Harap-Alb”?',
      options: ['Ioan Slavici', 'Ion Creangă', 'Petre Ispirescu', 'Barbu Ștefănescu Delavrancea'],
      correctIndex: 1,
      category: 'Cultură & Arte'
    },
    {
      id: 'demo-mcq-30',
      prompt: 'Câte laturi are un poligon numit dodecagon?',
      options: ['10', '12', '14', '20'],
      correctIndex: 1,
      category: 'Cultură generală'
    }
  ],
  rapid: [
    {
      id: 'demo-rap-01',
      prompt: 'Ce înălțime (în metri) are Vârful Moldoveanu, cel mai înalt din România?',
      answer: 2544
    },
    {
      id: 'demo-rap-02',
      prompt: 'În ce an a fost lansat oficial primul telefon iPhone de către Apple?',
      answer: 2007
    },
    {
      id: 'demo-rap-03',
      prompt: 'Câte state membre are Uniunea Europeană?',
      answer: 27
    },
    {
      id: 'demo-rap-04',
      prompt: 'În ce an a pășit Neil Armstrong pentru prima dată pe Lună?',
      answer: 1969
    },
    {
      id: 'demo-rap-05',
      prompt: 'Câte oase are în mod normal scheletul unui om adult?',
      answer: 206
    },
    {
      id: 'demo-rap-06',
      prompt: 'Câte județe are România (fără Municipiul București)?',
      answer: 41
    },
    {
      id: 'demo-rap-07',
      prompt: 'La ce temperatură (în grade Celsius) fierbe apa pură la presiune atmosferică normală?',
      answer: 100
    },
    {
      id: 'demo-rap-08',
      prompt: 'În ce an s-a născut poetul Mihai Eminescu?',
      answer: 1850
    },
    {
      id: 'demo-rap-09',
      prompt: 'Câte minute are o zi întreagă (24 de ore)?',
      answer: 1440
    },
    {
      id: 'demo-rap-10',
      prompt: 'În ce an a obținut Nadia Comăneci prima notă de 10 din istoria gimnasticii olimpice?',
      answer: 1976
    },
    {
      id: 'demo-rap-11',
      prompt: 'Câți dinți permanenți are în mod complet un adult (inclusiv măselele de minte)?',
      answer: 32
    },
    {
      id: 'demo-rap-12',
      prompt: 'În ce an a căzut Zidul Berlinului?',
      answer: 1989
    },
    {
      id: 'demo-rap-13',
      prompt: 'Care este distanța oficială a unui maraton olimpic, în kilometri (cu zecimale)?',
      answer: 42.195
    },
    {
      id: 'demo-rap-14',
      prompt: 'În ce an a aderat România la NATO?',
      answer: 2004
    },
    {
      id: 'demo-rap-15',
      prompt: 'Câte pătrate (câmpuri) are în total o tablă standard de șah?',
      answer: 64
    },
    {
      id: 'demo-rap-16',
      prompt: 'În ce an a fost inaugurat Podul Anghel Saligny de la Cernavodă?',
      answer: 1895
    },
    {
      id: 'demo-rap-17',
      prompt: 'Câte secunde are o oră?',
      answer: 3600
    },
    {
      id: 'demo-rap-18',
      prompt: 'Care este numărul atomic al oxigenului în tabelul periodic al elementelor?',
      answer: 8
    }
  ]
};

/**
 * Validează și normalizează un pachet de întrebări (client + server).
 */
export function validateQuestionPack(pack) {
  const errors = [];
  const warnings = [];

  if (!pack || typeof pack !== 'object') {
    return { valid: false, errors: ['Pachetul trebuie să fie un obiect JSON valid.'], warnings, sanitized: null };
  }

  const name = typeof pack.name === 'string' ? pack.name.trim() : '';
  if (!name) {
    errors.push('Numele pachetului este obligatoriu.');
  }

  const rawMcq = Array.isArray(pack.mcq) ? pack.mcq : [];
  const rawRapid = Array.isArray(pack.rapid) ? pack.rapid : [];

  const sanitizedMcq = [];
  rawMcq.forEach((q, idx) => {
    const prompt = typeof q?.prompt === 'string' ? q.prompt.trim() : '';
    const options = Array.isArray(q?.options) ? q.options.map((o) => String(o ?? '').trim()) : [];
    const correctIndex = Number(q?.correctIndex);
    const category = typeof q?.category === 'string' && q.category.trim() ? q.category.trim() : 'Cultură generală';

    if (!prompt) {
      errors.push(`Grilă #${idx + 1}: lipsește textul întrebării.`);
      return;
    }
    if (options.length !== 4 || options.some((o) => !o)) {
      errors.push(`Grilă #${idx + 1}: sunt necesare exact 4 variante nevide.`);
      return;
    }
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      errors.push(`Grilă #${idx + 1}: indexul răspunsului corect trebuie să fie între 0 și 3.`);
      return;
    }

    sanitizedMcq.push({
      id: q.id || `mcq-${Date.now()}-${idx}`,
      prompt,
      options,
      correctIndex,
      category
    });
  });

  const sanitizedRapid = [];
  rawRapid.forEach((q, idx) => {
    const prompt = typeof q?.prompt === 'string' ? q.prompt.trim() : '';
    const answer = typeof q?.answer === 'string'
      ? Number(q.answer.replace(',', '.').trim())
      : Number(q?.answer);

    if (!prompt) {
      errors.push(`Rapidă #${idx + 1}: lipsește textul întrebării.`);
      return;
    }
    if (!Number.isFinite(answer)) {
      errors.push(`Rapidă #${idx + 1}: răspunsul trebuie să fie un număr valid.`);
      return;
    }

    sanitizedRapid.push({
      id: q.id || `rap-${Date.now()}-${idx}`,
      prompt,
      answer
    });
  });

  if (sanitizedMcq.length === 0) {
    errors.push('Pachetul trebuie să conțină cel puțin 1 întrebare Grilă.');
  }
  if (sanitizedRapid.length === 0) {
    errors.push('Pachetul trebuie să conțină cel puțin 1 întrebare Rapidă.');
  }

  if (sanitizedMcq.length > 0 && sanitizedMcq.length < RECOMMENDED_MIN_MCQ) {
    warnings.push(
      `Ai doar ${sanitizedMcq.length} întrebări Grilă (recomandat minim ${RECOMMENDED_MIN_MCQ}). Întrebările se vor recicla ordonat dacă se epuizează.`
    );
  }
  if (sanitizedRapid.length > 0 && sanitizedRapid.length < RECOMMENDED_MIN_RAPID) {
    warnings.push(
      `Ai doar ${sanitizedRapid.length} întrebări Rapide (recomandat minim ${RECOMMENDED_MIN_RAPID}). Întrebările se vor recicla ordonat dacă se epuizează.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    sanitized:
      errors.length === 0
        ? {
            id: pack.id || `pack-${Date.now()}`,
            name: name.slice(0, 80),
            description: typeof pack.description === 'string' ? pack.description.trim().slice(0, 200) : '',
            isBuiltIn: Boolean(pack.isBuiltIn),
            updatedAt: new Date().toISOString(),
            mcq: sanitizedMcq,
            rapid: sanitizedRapid
          }
        : null
  };
}