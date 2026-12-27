import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DragandDrop from './DragandDrop.vue';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  setzeEinkaufsliste: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock('../stores/einkaufsliste', () => ({
  setzeEinkaufsliste: mocks.setzeEinkaufsliste,
}));

describe('DragandDrop', () => {
  const einkaufsliste = [
    {
      name: 'tomate',
      menge_feste_Lebensmittel: 200,
      menge_fluessigkeiten: 0,
      einheit: 'g',
      kategorie: 'Gemüse',
    },
  ];
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => einkaufsliste,
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('sendet höchstens fünf PDFs und zeigt die Antwort über die Einkaufsliste an', async () => {
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const wrapper = mount(DragandDrop);
    const dateien = Array.from(
      { length: 6 },
      (_, index) =>
        new File([`Rezept ${index + 1}`], `rezept-${index + 1}.pdf`, {
          type: 'application/pdf',
        }),
    );
    const dropEvent = new Event('drop', {
      bubbles: true,
      cancelable: true,
    });

    Object.defineProperty(dropEvent, 'dataTransfer', {
      value: { files: dateien },
    });
    wrapper.find('.dropzone-area').element.dispatchEvent(dropEvent);
    await wrapper.get('.button-berechne-menge').trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.PDFDateiSeitenliste')).toHaveLength(5);
    expect(alert).toHaveBeenCalledWith(
      "Maximum von 5 PDF's erreicht! Es dürfen keine weiteren Dateien hinzugefügt werden!",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/einheiten-auslesen-standardisieren/berechne',
      expect.objectContaining({ method: 'POST' }),
    );

    const body = fetchMock.mock.calls[0]?.[1]?.body;
    expect(body).toBeInstanceOf(FormData);
    if (!(body instanceof FormData)) {
      throw new Error('Expected the request body to be FormData.');
    }
    expect(body.getAll('rezepte')).toHaveLength(5);
    expect(mocks.setzeEinkaufsliste).toHaveBeenCalledWith(einkaufsliste);
    expect(mocks.push).toHaveBeenCalledWith({ name: 'einkaufsliste' });
  });

  it('sendet keinen Request, wenn keine PDF hochgeladen wurde', async () => {
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const wrapper = mount(DragandDrop);

    await wrapper.get('.button-berechne-menge').trigger('click');

    expect(alert).toHaveBeenCalledWith('Mindestens eine Datei hochladen');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
