/**
 * background.ts (service worker — MV3)
 * ---------------------------------------------------------------------------
 * FASE 1: não faz nada além de logar a instalação. Existe desde já para que
 * a estrutura de pastas do projeto já corresponda à arquitetura final.
 *
 * FASE 4 (planejado):
 *  - Registrar um `chrome.alarms` periódico (ex.: a cada 6h) para consultar a
 *    API REST e sincronizar `data/catalog.json` -> IndexedDB automaticamente,
 *    sem precisar reinstalar a extensão.
 *  - Lembrete: service workers MV3 são não-persistentes. Nunca usar
 *    setInterval/setTimeout de longa duração aqui — sempre chrome.alarms.
 */

chrome.runtime.onInstalled.addListener((details) => {
  console.log(`[Karaokê YouTube] Instalado/atualizado (${details.reason}).`);

  // TODO (Fase 4): chrome.alarms.create("sync-catalog", { periodInMinutes: 360 });
});

// TODO (Fase 4):
// chrome.alarms.onAlarm.addListener((alarm) => {
//   if (alarm.name === "sync-catalog") {
//     // buscar catálogo na API REST e persistir no IndexedDB
//   }
// });

export {};
