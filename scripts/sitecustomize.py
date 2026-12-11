# prototype-audit (cloud copy, 10/12/2026): every audit browser starts as Bruno Pozzani,
# the same as clicking his tile on the "Quem é você?" picker (#qv). Without it #qv covers
# the page and layout/overlap checks give false alarms. Re-applied on every navigation,
# so it survives localStorage.clear()+reload.
import os
_INIT="try{if(!localStorage.getItem('systaag_quem'))localStorage.setItem('systaag_quem','%s')}catch(e){}"%os.environ.get('AUDIT_LOGIN','bruno.pozzani')
try:
    from playwright.async_api import Browser as _AB
    _anc=_AB.new_context;_anp=_AB.new_page
    async def _nc(self,*a,**k):
        c=await _anc(self,*a,**k);await c.add_init_script(_INIT);return c
    async def _np(self,*a,**k):
        p=await _anp(self,*a,**k);await p.add_init_script(_INIT);return p
    _AB.new_context=_nc;_AB.new_page=_np
    from playwright.sync_api import Browser as _SB
    _snc=_SB.new_context;_snp=_SB.new_page
    def _snc2(self,*a,**k):
        c=_snc(self,*a,**k);c.add_init_script(_INIT);return c
    def _snp2(self,*a,**k):
        p=_snp(self,*a,**k);p.add_init_script(_INIT);return p
    _SB.new_context=_snc2;_SB.new_page=_snp2
except Exception as e:
    pass
