// Runs once, before any test file starts. Every test file starts its own
// in-memory MongoDB, and on a machine that hasn't downloaded MongoDB yet (a
// fresh clone, or a GitHub check after the packages change) they all tried to
// download it at the same moment and some failed. Downloading it here first
// means every test file finds it ready.
import { MongoBinary } from "mongodb-memory-server"

export default async function setup() {
  await MongoBinary.getPath()
}
