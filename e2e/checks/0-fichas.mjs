/** Addresses of the sections of a cheat sheet. `t.b` (browser) and `t.srv` (fake server) only exist inside a check. */
export default (t) => {
  const { check, start, visit, at } = t
  check('2B · La sección de una cheat sheet tiene dirección', async () => {
    await start('overview')
    await visit('#/chuletas/docker')
    const id = await t.b.js(() => [...document.querySelectorAll('[id^="cs-"]')].at(-1).id.slice(3))
    await visit(`#/chuletas/docker/${id}`)
    await t.b.until('baja hasta ella', () => t.b.js((x) => scrollY > 200 && document.getElementById(`cs-${x}`).getBoundingClientRect().top < innerHeight, id))
    await at(`#/chuletas/docker/${id}`)
    return id
  })
}
