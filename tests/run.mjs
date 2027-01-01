import sprint from './sprint.js'
import expansion from './phase165.js'
import mastery from './mastery.js'
import {createServer} from 'vite'
import verify from './phase163.js'
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 console.log(await sprint(name=>server.ssrLoadModule('/src/gameplay/'+name+'.ts')))
 console.log(await mastery(name=>server.ssrLoadModule('/src/gameplay/'+name+'.ts')))
 console.log(await verify(name=>server.ssrLoadModule('/src/gameplay/'+name+'.ts')))
 console.log(await expansion(name=>server.ssrLoadModule('/src/gameplay/'+name+'.ts')))
}finally{await server.close()}
