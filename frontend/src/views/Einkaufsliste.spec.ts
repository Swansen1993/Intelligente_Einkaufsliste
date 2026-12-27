import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { einkaufsliste } from '../stores/einkaufsliste';
import Einkaufsliste from './Einkaufsliste.vue';

const zutaten = [
  {
    name: 'tomate',
    menge_feste_Lebensmittel: 200,
    menge_fluessigkeiten: 0,
    einheit: 'g',
    kategorie: 'Gemüse',
  },
  {
    name: 'milch',
    menge_feste_Lebensmittel: 0,
    menge_fluessigkeiten: 12.345,
    einheit: 'ml',
    kategorie: 'Milchprodukte',
  },
  {
    name: 'salz',
    menge_feste_Lebensmittel: 0,
    menge_fluessigkeiten: 0,
    einheit: 'nb',
    kategorie: 'Gewürze',
  },
  {
    name: 'mehl',
    menge_feste_Lebensmittel: 1,
    menge_fluessigkeiten: 0,
    einheit: 'pck',
    kategorie: 'Gewürze',
  },
];

function mountEinkaufsliste() {
  return mount(Einkaufsliste, {
    global: {
      stubs: {
        RouterLink: {
          template: '<a><slot /></a>',
        },
      },
    },
  });
}

describe('Einkaufsliste', () => {
  beforeEach(() => {
    einkaufsliste.value = [...zutaten];
  });

  afterEach(() => {
    einkaufsliste.value = [];
  });

  it('gruppiert Zutaten und zeigt Mengen passend zur Einheit an', () => {
    const wrapper = mountEinkaufsliste();

    expect(wrapper.findAll('.kategorie')).toHaveLength(3);
    expect(wrapper.text()).toContain('Tomate');
    expect(wrapper.text()).toContain('200 g');
    expect(wrapper.text()).toContain('12.35 ml');
    expect(wrapper.text()).toContain('n. B.');
    expect(wrapper.text()).toContain('1 Pck.');
    expect(wrapper.text()).toContain('0 von 4 Zutaten abgehakt');
  });

  it('aktualisiert den Fortschritt beim Abhaken und setzt die Auswahl zurück', async () => {
    const wrapper = mountEinkaufsliste();
    const ersteZutat = wrapper.get<HTMLInputElement>('input[type="checkbox"]');

    await ersteZutat.setValue(true);

    expect(wrapper.text()).toContain('1 von 4 Zutaten abgehakt');
    expect(ersteZutat.element.checked).toBe(true);

    await wrapper.get('button').trigger('click');

    expect(wrapper.text()).toContain('0 von 4 Zutaten abgehakt');
    expect(ersteZutat.element.checked).toBe(false);
  });

  it('zeigt bei leerer Einkaufsliste einen Upload-Hinweis', () => {
    einkaufsliste.value = [];
    const wrapper = mountEinkaufsliste();

    expect(wrapper.find('.leer').exists()).toBe(true);
    expect(wrapper.text()).toContain('Es wurden noch keine Rezepte verarbeitet.');
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(0);
  });
});
