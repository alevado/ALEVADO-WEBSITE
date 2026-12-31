const assert = require('node:assert/strict')
const fs = require('node:fs')
const {validate} = require('../editor/validate.cjs')
const defaults = JSON.parse(fs.readFileSync(require.resolve('../motion/site.js'),'utf8').replace(/^window\.alevado=/,''))
const original = validate(defaults)
assert.equal(original.films.mm,'mm')
assert.equal(original.labels.menuContact,'Contact us')
assert.equal(original.employers.length,9)
const custom = {id:'extra-test',title:'A new section',body:'Details & context'}
const next = {...original,sections:[...original.sections,custom.id],custom:[custom],
  films:{...original.films,hero:'sd'},labels:{...original.labels,training:'Courses'}}
assert.deepEqual(validate(next),next)
for(const invalid of [
 {custom:[{...custom,id:'contact'}]},
 {custom:[custom,custom]},
 {sections:[...next.sections,'extra-test']},
 {hidden:['contact']},
 {films:{mm:'../private'}},
 {labels:{menuContact:' '.repeat(12)}},
 {employers:[]},
 {map:'javascript:alert(1)'},
 {linkedin:'https://linkedin.com.example.org'},
 {theme:9},
 {placed:original.trained+1}
]) assert.throws(()=>validate({...next,...invalid}))
const extraCourse=['PM','Plant Maintenance',...original.modules[0].slice(2,11),{units:[['Orders','Plan and release a maintenance order.']]}]
const courseSite=validate({...original,modules:[extraCourse,...original.modules.slice(1)]})
assert.equal(courseSite.films.pm,'hero')
assert.equal(courseSite.modules[0][11].units.length,1)
for(const modules of [[],[extraCourse,extraCourse],[['HOME',...extraCourse.slice(1)]],[['../',...extraCourse.slice(1)]]])
 assert.throws(()=>validate({...original,modules}))
console.log('PASS existing content migration, custom sections, labels, media, contact links, counts and theme validation')
