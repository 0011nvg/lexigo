import assert from 'node:assert/strict';
import W from '../written-policy.js';
for(const en of ['apple','living room','get up','ice-cream',"don't",'Mr.','  school  bag  '])assert.equal(W.eligible({en}),true,en);
for(const en of ['','go to school','I agree','Are you?','How are you?','I like cats.','a/an'])assert.equal(W.eligible({en}),false,en);
console.log('PASS written vocabulary policy');
