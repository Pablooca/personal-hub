import type { Project, ProjectTask } from '../../lib/types.ts'
import { isOriginalTicket, textHash } from './sync.ts'

/** Titles of the first roadmap, with generic projects. Replaced by the ones on sports data. */
const RETIRED = new Set([
  'logscope: analizador de logs en la terminal',
  'pricewatch: vigilante de precios con API',
  'vecsearch: buscador vectorial en C, Cython y CUDA',
  'ledger: contabilidad de doble entrada en la terminal',
  'booking: reservas sin solapamientos',
  'order-saga: pedidos con microservicios y eventos',
  'csvstat: estadísticas de CSV en C',
  'jobd: gestor de tareas con hilos y SQLite',
  'minikv: base clave-valor compatible con Redis',
])

/** `textHash` of every description, notes and task (title and text) they were created with, to tell what the user has written. */
const ORIGINAL = new Set(
  `
    erfnc4 1sonrf0 1gnrf2v 1lrflfx 1r5xriu f922ov 1kfbmqy 1umcnrl 1078vhc 1o0pnse iwokfk s3oole eoa6zk 1qqe3hz 1o07jou zs2aok 1faslhn u9kqxt 1wfh6bx
    14a45l3 18gpnf4 1ducpiq 17hblxc 1hdv9ba 1lmiqt8 8x4fwo 1cxcygs 1pto4qv 19tugp5 hxf2p9 14hxh56 1fvs1cq f2ehe0 aghnxl 1dwhaqn 83makc ggk0a3 hrcsbe
    frxcud 1rb75s7 1tyaa4a tg4n5f ypsv6i 18k38qh 1xfkp7k 77spx4 1q09qmz twuriz 1i7n4ee 7jdpoi fq56ca 24mcck 1jofpq1 1cs0ss1 1pdq7a4 1alr9yt cg208r 1fksff0
    1pbv3kz hfs6tl fym0ai 194040m 1kgm3v0 1ok7qrm xj25g7 1glvnbi rn3zcu sk2won 4s7iid vluq3n 1p4n94z rywzev 1dhq5ae 6skdk0 1hfv0jj ega8fk 1pi4i8o 31wpbe
    1xynfag einc6v 1qzggd2 1iuqqe 9zwc8w 1qn9hgl 1qz7o1f 6u4jic 1ugv15u 50v7nc 19hh3lb 1hbgwh6 1db52dc 1n3d3p5 162vybs wkfmqb sz529v edc4a4 1r290hk
    1uf5tup a21rq8 10wkvtm 1trg2es c2v86b 1mwzlyx nbe3sy 165rtis 8uhn4h 1mw9zaw 1cb6vn1 2fk40 17356tf 11svvwb yhyf5c 1cmjw3t 1r4at2k 1476568 1d74r7
    1psws0o t2l4rl hmrr0z 5nebmo 1jeax5d 14d6wja no4ekr jfpuln y95qpo 10jgbs2 pkhk8i 1i5pya1 hzpvhi 1muxdo1 1kxe1kz 13bsffl 1v6n7ll fyauts 1d7thxa 1v1s6vk
    n9ahv1 51sovs 6cs8u9 bnu54d 1r2qjzq 12lwm7m nf562x frp0q4 rdwgx7 1uuidg5 na4ofd 134hlb1 c8ftgj ibt7m5 s7ogl 1161uog 1sk48y4 1opxl8x 1hr9n70 zg873u
    ndfh0x 12sz9qw 1m1pt5z 1qxvrik 1b3k58k 1bt00tq obq9bz 1su5q5d 12ox5mu cqq5wi jb7llb 1p9c1x7 p0q369 17ymb2y 1kgbkk9 y4yteu q78h39 10ltnmv 1tpsx11
    1muac40 157gji9 1v3ycst 13qjsnr 1knydw3 10aaydn 16ghgw6 kdg1hg 1j9o4y5 3dhk39 9z5zu6 1ff749w 1szxbev 1ku9zl3 1lltaw8 1bkaxgg 339676 1n5n3c8
  `.trim().split(/\s+/),
)

/** Projects of the first roadmap that the user still has, split by whether there is anything of theirs in them. */
export function retiredProjects(projects: Project[], tasks: ProjectTask[]): { untouched: Project[]; started: Project[] } {
  const original = (t: ProjectTask) => isOriginalTicket(t) || ORIGINAL.has(textHash(`${t.title}\n${t.description ?? ''}`))
  const worked = new Set(tasks.filter((t) => t.is_done || t.status !== 'todo' || t.start_date || t.due_date || !original(t)).map((t) => t.project_id))
  const isStarted = (p: Project) =>
    p.status !== 'backlog' || p.progress > 0 || !!p.repo_url || !!p.pinned_at || !ORIGINAL.has(textHash(p.description)) || !ORIGINAL.has(textHash(p.notes)) || worked.has(p.id)
  const own = projects.filter((p) => RETIRED.has(p.title))
  return { untouched: own.filter((p) => !isStarted(p)), started: own.filter(isStarted) }
}
