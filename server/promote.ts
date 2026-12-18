import { tx, close } from './db.ts'
const [email, role = 'admin'] = process.argv.slice(2)
try {
  await tx(async (q) => {
    const [u] = await q('select id from users where email=$1 and verified', [
      email?.toLowerCase(),
    ])
    if (!u)
      throw Error(
        'Use npm run admin -- verified@email.example [admin|editor|reviewer|teacher|support|remove]',
      )
    if (role === 'remove') await q('delete from staff where user_id=$1', [u.id])
    else
      await q(
        'insert into staff values($1,$2) on conflict(user_id) do update set role=$2',
        [u.id, role],
      )
    await q(
      "insert into audit(actor,action,subject) values(null,'operator role',$1)",
      [u.id + ' ' + role],
    )
    console.log('Updated role')
  })
} finally {
  await close()
}
