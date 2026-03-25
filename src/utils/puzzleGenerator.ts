import { PuzzleType, Puzzle } from '../types';

// Helper to generate a unique ID for a puzzle based on its content
function generateId(type: string, content: string): string {
  return `${type}_${content.replace(/\s+/g, '_').toLowerCase()}`;
}

export function generatePatternPuzzle(difficulty: number, solvedIds: string[] = []): Puzzle {
  const generate = () => {
    const types = ['numbers', 'colors', 'shapes', 'emojis'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    let items: any[] = [];
    let answer: any;
    let question = 'What comes next in the pattern?';

    switch (type) {
      case 'numbers': {
        // Simple addition patterns: 1, 2, 3... or 2, 4, 6... or 5, 10, 15...
        const steps = [1, 2, 5, 10];
        const step = steps[Math.floor(Math.random() * Math.min(difficulty, steps.length))];
        const start = Math.floor(Math.random() * 5) * step;
        items = [start, start + step, start + step * 2, start + step * 3];
        answer = start + step * 4;
        break;
      }
      case 'colors': {
        // Simple ABAB or AABB patterns
        const palette = ['🔴', '🔵', '🟢', '🟡', '🟠', '🟣'];
        const c1 = palette[Math.floor(Math.random() * palette.length)];
        let c2 = palette[Math.floor(Math.random() * palette.length)];
        while (c1 === c2) c2 = palette[Math.floor(Math.random() * palette.length)];
        
        if (Math.random() > 0.5) {
          // ABAB pattern
          items = [c1, c2, c1, c2, c1];
          answer = c2;
        } else {
          // AABB pattern
          items = [c1, c1, c2, c2, c1];
          answer = c1;
        }
        break;
      }
      case 'shapes': {
        // Simple patterns with geometric shapes
        const shapes = ['▲', '■', '●', '★', '◆', '♥'];
        const s1 = shapes[Math.floor(Math.random() * shapes.length)];
        let s2 = shapes[Math.floor(Math.random() * shapes.length)];
        while (s1 === s2) s2 = shapes[Math.floor(Math.random() * shapes.length)];
        
        // ABCABC pattern for higher difficulty, else ABAB
        if (difficulty > 3 && Math.random() > 0.5) {
          let s3 = shapes[Math.floor(Math.random() * shapes.length)];
          while (s3 === s1 || s3 === s2) s3 = shapes[Math.floor(Math.random() * shapes.length)];
          items = [s1, s2, s3, s1, s2];
          answer = s3;
        } else {
          items = [s1, s2, s1, s2, s1];
          answer = s2;
        }
        break;
      }
      case 'emojis': {
        // Fun emoji patterns
        const emojis = ['🍎', '🍌', '🍇', '🍓', '🍍', '🥝', '🐶', '🐱', '🐭', '🐹', '🐰', '🦊'];
        const e1 = emojis[Math.floor(Math.random() * emojis.length)];
        let e2 = emojis[Math.floor(Math.random() * emojis.length)];
        while (e1 === e2) e2 = emojis[Math.floor(Math.random() * emojis.length)];
        
        items = [e1, e1, e2, e1, e1];
        answer = e2;
        break;
      }
    }

    const questionText = `${question}\n\n${items.join(' ')} ?`;
    const id = generateId('pattern', questionText);
    
    return { id, question: questionText, answer, type: PuzzleType.PATTERN };
  };

  let puzzleData = generate();
  let attempts = 0;
  while (solvedIds.includes(puzzleData.id) && attempts < 10) {
    puzzleData = generate();
    attempts++;
  }

  // Generate options
  const options = [puzzleData.answer];
  if (typeof puzzleData.answer === 'number') {
    while (options.length < 4) {
      const wrong = Math.max(0, puzzleData.answer + (Math.floor(Math.random() * 7) - 3));
      if (!options.includes(wrong)) options.push(wrong);
    }
  } else {
    // For symbols/emojis, pick from the same pool
    const pool = ['🔴', '🔵', '🟢', '🟡', '🟠', '🟣', '▲', '■', '●', '★', '◆', '♥', '🍎', '🍌', '🍇', '🍓', '🍍', '🥝', '🐶', '🐱', '🐭', '🐹', '🐰', '🦊'];
    while (options.length < 4) {
      const wrong = pool[Math.floor(Math.random() * pool.length)];
      if (!options.includes(wrong)) options.push(wrong);
    }
  }

  return {
    ...puzzleData,
    difficulty,
    options: options.sort(() => Math.random() - 0.5),
    points: 10 * difficulty
  };
}

export function generateOddOneOutPuzzle(difficulty: number, solvedIds: string[] = []): Puzzle {
  const generate = () => {
    const categories = [
      { name: 'Fruits', items: ['🍎', '🍌', '🍇', '🍓'], odd: ['🥦', '🚗', '🐶'] },
      { name: 'Vehicles', items: ['🚗', '🚲', '✈️', '🚢'], odd: ['🏠', '🌲', '🍔'] },
      { name: 'Animals', items: ['🐶', '🐱', '🦁', '🐘'], odd: ['🍕', '⚽', '🔑'] },
      { name: 'Colors', items: ['🔴', '🔴', '🔴'], odd: ['🔵', '🟢', '🟡'] },
      { name: 'Shapes', items: ['▲', '▲', '▲'], odd: ['■', '●', '★'] },
    ];

    const cat = categories[Math.floor(Math.random() * categories.length)];
    const pool = [...cat.items].sort(() => Math.random() - 0.5).slice(0, 3);
    const oddItem = cat.odd[Math.floor(Math.random() * cat.odd.length)];
    const options = [...pool, oddItem];
    
    const questionText = `Which one is the odd one out?`;
    const id = generateId('odd', options.sort().join(''));

    return { id, question: questionText, answer: oddItem, options, type: PuzzleType.ODD_ONE_OUT };
  };

  let puzzleData = generate();
  let attempts = 0;
  while (solvedIds.includes(puzzleData.id) && attempts < 10) {
    puzzleData = generate();
    attempts++;
  }

  return {
    ...puzzleData,
    difficulty,
    options: puzzleData.options.sort(() => Math.random() - 0.5),
    points: 15 * difficulty
  };
}

export function generateCountingPuzzle(difficulty: number, solvedIds: string[] = []): Puzzle {
  const generate = () => {
    const pool = ['🍎', '🍌', '🍇', '🍓', '🐶', '🐱', '🦁', '🐘', '🚗', '🚲', '✈️', '🚢', '⚽', '🏀', '🎾', '🏐'];
    const targetEmoji = pool[Math.floor(Math.random() * pool.length)];
    const count = Math.floor(Math.random() * (5 + difficulty)) + 1;
    
    let displayItems = [];
    for (let i = 0; i < count; i++) displayItems.push(targetEmoji);
    
    // Add some noise (other emojis) to make it a bit more challenging but still elementary
    if (difficulty > 2) {
      let noiseEmoji = pool[Math.floor(Math.random() * pool.length)];
      while (noiseEmoji === targetEmoji) noiseEmoji = pool[Math.floor(Math.random() * pool.length)];
      const noiseCount = Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < noiseCount; i++) displayItems.push(noiseEmoji);
    }

    // Shuffle display items
    displayItems.sort(() => Math.random() - 0.5);

    const questionText = `How many ${targetEmoji} can you see?\n\n${displayItems.join(' ')}`;
    // ID should be based on the content to allow solvedIds to track it, 
    // but we want variety, so we include the noise in the ID if present.
    const id = generateId('counting', `${targetEmoji}_${count}_${displayItems.join('')}`);

    return { id, question: questionText, answer: count, type: PuzzleType.COUNTING };
  };

  let puzzleData = generate();
  let attempts = 0;
  while (solvedIds.includes(puzzleData.id) && attempts < 10) {
    puzzleData = generate();
    attempts++;
  }

  const options = [puzzleData.answer];
  while (options.length < 4) {
    const wrong = Math.max(1, puzzleData.answer + (Math.floor(Math.random() * 5) - 2));
    if (!options.includes(wrong)) options.push(wrong);
  }

  return {
    ...puzzleData,
    difficulty,
    options: options.sort(() => Math.random() - 0.5),
    points: 15 * difficulty
  };
}

export function generateStrategyPuzzle(difficulty: number, solvedIds: string[] = []): Puzzle {
  const generate = () => {
    // Logic grid style: "If A > B and B > C, then..."
    const names = ['Alice', 'Bob', 'Charlie'];
    const colors = ['Red', 'Blue', 'Green'];
    
    const p1 = names[Math.floor(Math.random() * names.length)];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    const questionText = `${p1} is wearing a ${color} hat. What color is ${p1}'s hat?`;
    const id = generateId('strategy', questionText);
    const options = colors;

    return { id, question: questionText, answer: color, options, type: PuzzleType.STRATEGY };
  };

  let puzzleData = generate();
  let attempts = 0;
  while (solvedIds.includes(puzzleData.id) && attempts < 10) {
    puzzleData = generate();
    attempts++;
  }

  return {
    ...puzzleData,
    difficulty,
    points: 30 * difficulty
  };
}

export function generateMathPuzzle(difficulty: number, solvedIds: string[] = []): Puzzle {
  const generate = () => {
    const ops = ['+', '-', '*', '/'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    
    let a: number, b: number, answer: number;
    let questionText = '';

    switch (op) {
      case '+':
        a = Math.floor(Math.random() * (10 * difficulty)) + 1;
        b = Math.floor(Math.random() * (10 * difficulty)) + 1;
        answer = a + b;
        questionText = `${a} + ${b} = ?`;
        break;
      case '-':
        a = Math.floor(Math.random() * (10 * difficulty)) + 10;
        b = Math.floor(Math.random() * a) + 1;
        answer = a - b;
        questionText = `${a} - ${b} = ?`;
        break;
      case '*':
        a = Math.floor(Math.random() * (difficulty + 2)) + 1;
        b = Math.floor(Math.random() * 10) + 1;
        answer = a * b;
        questionText = `${a} × ${b} = ?`;
        break;
      case '/':
        b = Math.floor(Math.random() * (difficulty + 2)) + 1;
        answer = Math.floor(Math.random() * 10) + 1;
        a = b * answer;
        questionText = `${a} ÷ ${b} = ?`;
        break;
      default:
        a = 1; b = 1; answer = 2; questionText = '1 + 1 = ?';
    }

    const id = generateId('math', questionText);
    return { id, question: questionText, answer, type: PuzzleType.MATH };
  };

  let puzzleData = generate();
  let attempts = 0;
  while (solvedIds.includes(puzzleData.id) && attempts < 10) {
    puzzleData = generate();
    attempts++;
  }

  const options = [puzzleData.answer];
  while (options.length < 4) {
    const offset = Math.floor(Math.random() * 5) + 1;
    const wrong = Math.random() > 0.5 ? puzzleData.answer + offset : Math.max(0, puzzleData.answer - offset);
    if (!options.includes(wrong)) options.push(wrong);
  }

  return {
    ...puzzleData,
    difficulty,
    options: options.sort(() => Math.random() - 0.5),
    points: 10 * difficulty
  };
}
