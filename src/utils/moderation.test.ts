import { describe, expect, it } from 'vitest';
import { checkContentModeration } from './moderation';

describe('checkContentModeration', () => {
  it('1. applies forbidden word lists according to text language (FR vs EN)', () => {
    expect(checkContentModeration('Loyer', "J'ai un retard de loyer ce mois-ci").ok).toBe(true);
    expect(
      checkContentModeration('Problem', "J'ai un retard de loyer et je ne sais pas quoi faire", {
        lang: 'FR',
      }).ok
    ).toBe(true);

    const enAbuse = checkContentModeration('Insult', 'You are a retard and an idiot', {
      lang: 'EN',
    });
    expect(enAbuse.ok).toBe(false);
  });

  it('2. allows amounts and dates while still blocking real phone numbers', () => {
    expect(checkContentModeration('Argent', 'Je dois 2 000 000 000 a la banque').ok).toBe(true);
    expect(checkContentModeration('Dette', 'Il me demande 150 000 000 fcfa cette semaine').ok).toBe(
      true
    );
    expect(checkContentModeration('Souvenir', 'Entre 12-05-2001 - 2010 tout a change').ok).toBe(
      true
    );

    expect(checkContentModeration('Contact', 'Appelle-moi au 90 12 34 56').ok).toBe(false);
    expect(checkContentModeration('Contact', 'Mon numero est +228 90 12 34 56').ok).toBe(false);
    expect(checkContentModeration('Tel', '06 12 34 56 78').ok).toBe(false);
  });

  it('3. catches plurals and spaced-out slurs without blocking innocent words', () => {
    expect(checkContentModeration('Colere', 'Ce sont vraiment des connards').ok).toBe(false);
    expect(checkContentModeration('Colere', 'Quel c o n n a r d').ok).toBe(false);
    expect(checkContentModeration('Rencontre', 'Je voudrais connaitre son avis').ok).toBe(true);
    expect(checkContentModeration('Etudes', "Je fais une analyse d'histoire").ok).toBe(true);
  });

  it('4. blocks messaging app names only with handle/number or contact solicitation', () => {
    expect(checkContentModeration('Bug', 'Ma whatsapp ne marche plus depuis hier').ok).toBe(true);
    expect(checkContentModeration('Bug', 'Telegram bug sur mon telephone').ok).toBe(true);

    expect(checkContentModeration('Contact', 'Ajoute-moi sur whatsapp +228 90 12 34 56').ok).toBe(
      false
    );
    expect(checkContentModeration('DM', 'Contacte-moi sur telegram @monpseudo').ok).toBe(false);
    expect(checkContentModeration('Snap', 'Add me on snapchat user_123').ok).toBe(false);
    expect(checkContentModeration('Link', 'Mon onlyfans est dispo').ok).toBe(false);
  });

  it('5. returns compassionate verified crisis resources for suicide mentions', () => {
    const res = checkContentModeration('Detresse', "J'ai pense au suicide ce soir");
    expect(res.ok).toBe(false);
    expect(res.isSelfHarm).toBe(true);
    expect(res.supportResources).toBeDefined();
    expect(res.supportResources?.lines.some((l) => l.number === '3114')).toBe(true);
    expect(res.supportResources?.directoryUrl).toBe('https://findahelpline.com/');

    const enRes = checkContentModeration('Help', 'I am having thoughts of suicide tonight', {
      lang: 'EN',
    });
    expect(enRes.isSelfHarm).toBe(true);
    expect(enRes.supportResources?.lines.some((l) => l.number === '988')).toBe(true);
  });

  it('6. blocks introduced full person names and PII with the gentle anonymity message', () => {
    const expected = 'Retire les infos personnelles pour rester anonyme.';
    expect(checkContentModeration('', "Mon ex s'appelle Jean Dupont et il m'a menti").reason).toBe(
      expected
    );
    expect(checkContentModeration('', 'Ecris moi a test@example.com').reason).toBe(expected);
    expect(checkContentModeration('', 'Regarde https://example.com').reason).toBe(expected);
    expect(checkContentModeration('', 'Appelle le 90 12 34 56').reason).toBe(expected);
  });
});
