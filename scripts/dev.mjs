// `pnpm dev` — 로컬 API(nukko-admin-api)를 같이 켜고 next dev 를 띄운다. 개발 서버는
// `.env.development` 대로 로컬 API(127.0.0.1:8000)를 본다 — 운영 API 에는 아직 배포 안 된 경로
// (게시판 등)를 만들며 확인하려는 것이다. DB 는 로컬 API 의 .env 대로 운영 서울 DB 다.
//
// - 8000 에 이미 무언가 떠 있으면 그것을 쓰고, 끌 때 건드리지 않는다.
// - 옆 폴더(../nukko-admin-api)에 venv 가 없으면 알리고 next dev 만 띄운다.
// - 어느 경로가 있는지는 그 저장소의 **지금 브랜치**가 정한다.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { connect } from "node:net";
import { resolve } from "node:path";

const API_DIR = resolve(import.meta.dirname, "../../nukko-admin-api");
const UVICORN = resolve(API_DIR, "venv/bin/uvicorn");
// .env.development 의 NUKKO_API_URL 과 같은 포트.
const API_PORT = 8000;

function isListening(port) {
  return new Promise((done) => {
    const socket = connect(port, "127.0.0.1");
    socket.once("connect", () => {
      socket.end();
      done(true);
    });
    socket.once("error", () => done(false));
  });
}

let api = null;
if (await isListening(API_PORT)) {
  console.log(`[dev] ${API_PORT} 에 떠 있는 API 를 씁니다.`);
} else if (existsSync(UVICORN)) {
  console.log(`[dev] 로컬 API 를 켭니다 (${API_DIR}, ${API_PORT})`);
  api = spawn(UVICORN, ["app.main:app", "--port", String(API_PORT)], {
    cwd: API_DIR,
    stdio: "inherit",
  });
} else {
  console.warn(
    `[dev] ${UVICORN} 가 없어 로컬 API 를 못 켰습니다 — API 를 읽는 화면은 깨집니다.\n` +
      `      nukko-admin-api 에서 python3 -m venv venv && ./venv/bin/pip install -r requirements.txt`,
  );
}

const next = spawn("next", ["dev", ...process.argv.slice(2)], { stdio: "inherit" });

function stopApi() {
  if (api && api.exitCode === null) api.kill("SIGTERM");
}
// Ctrl+C 는 같은 터미널의 자식들에게도 가므로 여기서는 next 가 끝나길 기다린다.
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => {});
next.on("exit", (code) => {
  stopApi();
  process.exit(code ?? 0);
});
