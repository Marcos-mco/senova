// Nota mínima: um número só, escolhido pelo usuário, que vale na hora.
//
// POR QUE ISTO EXISTE (08/dez/2026). Marcos pediu "nota mínima ajustável no Perfil" e depois
// disse que "as notas do Perfil não estão funcionando". Medido no dado dele:
//   1. o Perfil só oferecia três degraus (75 / 55 / "todas"): 70 era impossível de escolher, e
//      qualquer número intermediário salvo voltava ao degrau de baixo no próximo "Salvar";
//   2. salvar o Perfil NÃO aplicava a régua — ela só valia depois de voltar ao Início. Quem
//      salvava e ia olhar os Processos via tudo igual;
//   3. a gravação na régua nem conferia se o Worker tinha aceitado.
// Ele pediu 70 para todas as regiões. O dado continua por região (Worker e varredura intactos);
// a tela grava o mesmo número em todas.

const { html, carregarApp, exec, assert } = require('./_lib');
const { t, fim } = assert();

const campo = { value: '' };
const s = carregarApp(
  ['const _CRITERIO_DEFAULTS={', 'function _notaMinimaValida(', 'function _setCriterioUI(', 'function _lerCriterioUI(',
   'function _criterioParaVaga(', 'function _reavaliarTriagem(', 'function _scoreMinParaVaga('],
  {
    CRITERIO_MINIMO_VIAVEL: 46,
    _configVarredura: { score_minimo_por_regiao: { br: 55, espt: 55, de: 0, remoto: 55, us: 75 } },
    document: { getElementById: id => (id === 'vc-nota' ? campo : null) },
    _notaDoCard: v => (typeof v.score === 'number' ? v.score : null),
    _temTrabalhoReal: v => !!v.toque,
    classificacaoDoScore: () => null,
  }
);
const roda = e => exec(s, e);

console.log('=== o campo aceita qualquer número de 46 a 100 ===');
campo.value = '70';
const r = roda('_lerCriterioUI()');
t('70 vira 70 em todas as regiões', ['br', 'espt', 'de', 'remoto', 'us'].every(k => r[k] === 70));
campo.value = '63'; t('63 continua 63 (não cai para um degrau)', roda('_lerCriterioUI()').br === 63);
campo.value = '20'; t('abaixo de 46 sobe para o piso 46', roda('_lerCriterioUI()').us === 46);
t('e a tela mostra o número que valeu', campo.value === 46 || campo.value === '46');
campo.value = '150'; t('acima de 100 fica em 100', roda('_lerCriterioUI()').de === 100);
campo.value = ''; t('campo vazio mantém a régua atual, não inventa', roda('_lerCriterioUI()').br === 55);

console.log('\n=== abrir o Perfil mostra o número salvo ===');
roda('_setCriterioUI({br:70,espt:70,de:70,remoto:70,us:70})');
t('o campo mostra 70', String(campo.value) === '70');
roda('_setCriterioUI({br:63})');
t('o campo mostra 63, não um degrau', String(campo.value) === '63');

console.log('\n=== a régua nova vale para os cards ===');
roda(`_configVarredura={score_minimo_por_regiao:{br:70,espt:70,de:70,remoto:70,us:70}};
vagas=[{id:1,status:'lead',score:65,origemUrl:'https://www.linkedin.com/jobs/view/1/',timeline:[]},
       {id:2,status:'lead',score:65,toque:true,origemUrl:'https://www.linkedin.com/jobs/view/2/',timeline:[]},
       {id:3,status:'lead',score:72,origemUrl:'https://www.linkedin.com/jobs/view/3/',timeline:[]},
       {id:4,status:'triagem',score:71,origemUrl:'https://www.linkedin.com/jobs/view/4/',timeline:[]},
       {id:5,status:'aplicado',score:50,origemUrl:'https://www.linkedin.com/jobs/view/5/',timeline:[]}];
_reavaliarTriagem();`);
const st = id => roda(`vagas.find(v=>v.id===${id}).status`);
t('oportunidade com 65 que ninguém tocou sai para Para Considerar', st(1) === 'triagem');
t('oportunidade com 65 em que ele já trabalhou fica onde está', st(2) === 'lead');
t('oportunidade com 72 fica', st(3) === 'lead');
t('vaga com 71 que estava fora entra', st(4) === 'lead');
t('processo com CV enviado nunca é mexido pela régua', st(5) === 'aplicado');

console.log('\n=== salvar o Perfil aplica na hora ===');
const sp = html.slice(html.indexOf('async function salvarPerfil('), html.indexOf('// ── Alertas de vaga'));
t('confere se o Worker aceitou a régua', /if\(!_resCfg\.ok\) throw/.test(sp));
t('a régua da tela aberta passa a ser a nova', /_configVarredura=\{\.\.\.\(_configVarredura\|\|\{\}\),score_minimo_por_regiao:\{\.\.\.smr\}\}/.test(sp));
t('e os cards são reavaliados em seguida', sp.indexOf('_reavaliarTriagem()') > sp.indexOf('_configVarredura={'));

console.log('\n=== a tela antiga de degraus saiu ===');
t('não existe mais seletor por região', !/id="vc-(br|espt|de|remoto|us)"/.test(html));
t('existe o campo único de nota', /<input type="number" id="vc-nota" min="46" max="100"/.test(html));
t('ninguém mais escreve degrau no seletor', !/getElementById\(['`"]vc-['`"]?\s*\+/.test(html) && !/vc-\$\{k\}/.test(html));

fim();
