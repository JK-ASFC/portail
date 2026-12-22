import { animate, spring, splitText, stagger } from 'animejs';

// Les lettres des titres montent une à une, avec un léger rebond.
export function creerLettres(titres) {
  const coupes = titres.map((el) => splitText(el, { words: true, chars: true }));
  return (i) => {
    const el = titres[i];
    animate(coupes[i].chars, {
      y: ['0.7em', '0em'],
      rotate: [{ from: 9, to: 0 }],
      opacity: { from: 0, to: 1, duration: 220, ease: 'linear' },
      delay: stagger(26),
      ease: spring({ stiffness: 190, damping: 15 }),
    });
    const suite = el.parentElement.querySelectorAll('.faits li, .liste li');
    if (suite.length) animate(suite, { x: [26, 0], opacity: [0, 1], delay: stagger(65, { start: 160 }), duration: 520, ease: 'out(4)' });
  };
}
