import { describe, expect, it } from 'vitest';
import { classifyConfession, KEYWORDS, normalizeAiClassification } from './classifier';

describe('classifyConfession', () => {
  it('10. recognizes French plurals (e.g. copines, freres)', () => {
    const res = classifyConfession('Soiree', 'Mes copines et mes frères ne se parlent plus');
    expect(res.category).not.toBe('Autre');
    expect(['Famille', 'Amour']).toContain(res.category);
  });

  it('11. scopes keyword dictionaries to the detected language so EN "solo" is not ES "Triste"', () => {
    const res = classifyConfession('Today', 'I did it solo and I am proud of myself');
    expect(res.lang).toBe('EN');
    expect(res.category).not.toBe('Triste');
  });

  it('12. fixes "prett" typo to "pret" and includes common forms (amoureux, amoureuse)', () => {
    expect(KEYWORDS.Argent.fr).toContain('pret');
    expect(KEYWORDS.Argent.fr).not.toContain('prett');

    const money = classifyConfession('Banque', 'Je rembourse un pret depuis 2 ans');
    expect(money.category).toBe('Argent');

    const loveM = classifyConfession('Crush', 'Je suis amoureux de mon voisin');
    expect(loveM.category).toBe('Amour');

    const loveF = classifyConfession('Mon histoire', 'Je suis amoureuse depuis des mois');
    expect(loveF.category).toBe('Amour');
  });

  it('13. does not classify removed scripts as AR/ZH and keeps EN classification working', () => {
    const ar = classifyConfession('سر', 'أحب عائلتي وأمي كثيراً');
    expect(ar.lang).not.toBe('AR');
    expect(ar.lang).not.toBe('ZH');

    const en = classifyConfession('Secret', 'I miss my family and my mother so much');
    expect(en.lang).toBe('EN');
    expect(['Famille', 'Amour', 'Secret']).toContain(en.category);
  });

  it('14. returns the complete JSON schema with suggested title, intensity, and sub-category', () => {
    const res = classifyConfession('', 'Ma mère me manque tellement depuis cette dispute avec mes parents !');
    expect(res.langue).toBe('fr');
    expect(res.categorie).toBe('Famille');
    expect(res.sousCategorie).toBe('Parents');
    expect(res.intensite).toBeGreaterThanOrEqual(1);
    expect(res.intensite).toBeLessThanOrEqual(10);
    expect(res.confiance).toBeGreaterThanOrEqual(60);
    expect(res.tags.length).toBeGreaterThan(0);
    expect(res.titreSuggere.length).toBeGreaterThan(0);
  });

  it('15. forces categorie = Autre when confiance < 60 while keeping tags', () => {
    const lowAi = normalizeAiClassification(
      {
        langue: 'fr',
        categorie: 'Amour',
        sousCategorie: 'Ex',
        emotion: 'peur',
        intensite: 8,
        tags: ['ex', 'sms', 'nuit'],
        confiance: 42,
        titreSuggere: 'Un message inattendu',
      },
      '',
      'Texte ambigu'
    );
    expect(lowAi.categorie).toBe('Autre');
    expect(lowAi.tags).toEqual(['ex', 'sms', 'nuit']);
    expect(lowAi.emotion).toBe('peur');
    expect(lowAi.intensite).toBe(8);
    expect(lowAi.titreSuggere).toBe('Un message inattendu');

    const unknown = classifyConfession('', 'Bonjour tout le monde voici un petit message neutre');
    expect(unknown.confiance).toBeLessThan(60);
    expect(unknown.categorie).toBe('Autre');
  });

  it('16. detects peur and amour emotions accurately', () => {
    const fear = classifyConfession('', "J'ai tellement peur et je fais des crises d'angoisse chaque soir");
    expect(fear.emotion).toBe('peur');

    const love = classifyConfession('', "Je ressens un immense amour et je t'aime encore");
    expect(love.emotion).toBe('amour');
  });
});
