/* Shared keyboard-recall policy: one or two lexical words, not sentences. */
(function(root){
  function eligible(w){
    const text=String(typeof w==='string'?w:w?.en||'').trim();
    if(!text)return false;
    const parts=text.split(/\s+/);
    if(parts.length>2)return false;
    if(parts.length===2&&/^(I|you|he|she|it|we|they|there|this|that)$/i.test(parts[0]))return false;
    return parts.every(p=>/^[a-z]+(?:[-'’‘][a-z]+)*$/i.test(p)||/^(Mr|Mrs|Ms|Dr|St)\.$/i.test(p));
  }
  const api=Object.freeze({eligible});
  if(typeof module==='object'&&module.exports)module.exports=api;else root.LexiWritten=api;
})(typeof self!=='undefined'?self:this);
