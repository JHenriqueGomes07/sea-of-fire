// Opções da pessoa (som, câmera, tempo, comandos): guardadas no aparelho.
export const guarda = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } };
export const le = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
export const OPC = Object.assign({ vol: 80, musica: true, sens: 100, inv: false, ciclo: true, livre: false, cam: 3, vibra: true, botoes: 'auto', tamanho: 100, tinta: 100, canhoto: false, lugares: {} }, (() => { try { const o = JSON.parse(le('sof_opcoes') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })());
export const salvaOpcoes = () => guarda('sof_opcoes', JSON.stringify(OPC));
