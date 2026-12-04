import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FiscalFormData } from '../types/fiscal.js';
import { calcularFiscal } from './fiscalCalculations.js';
import { gerarTextoDespacho } from './dispatchGenerator.js';

const formDataBase: FiscalFormData = {
  fornecedor: 'Fornecedor de teste',
  cnpj: '12.345.678/0001-90',
  tipoObjeto: 'servico',
  regimeTributario: 'mei',
  valorTotal: 1000,
  suprimentoFundos: false,
  metodoIrrf: 'aliquota',
  aliquotaIrrf: 4.8,
  valorIrrfFixo: 0,
  statusCadastro: 'regular',
  cnaeCodigo: '9521-5/00',
  cnaeDescricao: 'Manutenção',
  itemLc: '14.01',
  lcDescricao: 'Manutenção',
  municipioIss: 'Cuiabá',
  retemIss: false,
  valorIss: 0,
  retemInss: false,
  servicoSujeitoCppMei: true,
  possuiSt: true,
  valorDescontoIcms: 0,
};

test('despacho mostra CPP separada das retenções e não avalia saldo do adiantamento', () => {
  const formData = { ...formDataBase };
  const calculo = calcularFiscal(formData);
  const despacho = gerarTextoDespacho(formData, calculo);
  const texto = despacho.html.replace(/\u00a0/g, ' ');

  assert.match(texto, /CPP Patronal — encargo separado/);
  assert.match(texto, /R\$ 200,00/);
  assert.match(texto, /encargo potencial do contratante; não é retenção na nota/i);
  assert.match(texto, /valor líquido a pagar ao fornecedor/i);
  assert.match(texto, /Não avalia a suficiência do valor informado para adiantamento/);
  assert.doesNotMatch(texto, /NÃO É SUFICIENTE|É SUFICIENTE|Saldo do Adiantamento/);
  assert.doesNotMatch(texto, /Servidor Responsável|Valor informado para adiantamento|Valor Solicitado/);
});

test('MEI recolhe ISSQN no DAS sem retenção na fonte mesmo se o formulário histórico marcar retenção', () => {
  const formData: FiscalFormData = {
    ...formDataBase,
    servicoSujeitoCppMei: false,
    retemIss: true,
    valorIss: 85,
  };
  const calculo = calcularFiscal(formData);
  const texto = gerarTextoDespacho(formData, calculo).html;

  assert.equal(calculo.valorIss, 0);
  assert.equal(calculo.retemIssEfetivo, false);
  assert.equal(calculo.totalRetencoes, 0);
  assert.equal(calculo.valorLiquido, formData.valorTotal);
  assert.match(texto, /recolhimento mensal do MEI junto ao DAS \(SIMEI\)/i);
  assert.doesNotMatch(texto, /ISSQN:.*(?:Retido na fonte|HAVERÁ RETENÇÃO)/i);
});

test('mantém a retenção de ISSQN selecionada para prestadores que não são MEI', () => {
  const formData: FiscalFormData = {
    ...formDataBase,
    regimeTributario: 'lucro',
    aliquotaIrrf: 0,
    servicoSujeitoCppMei: false,
    retemIss: true,
    valorIss: 85,
  };
  const calculo = calcularFiscal(formData);
  const texto = gerarTextoDespacho(formData, calculo).html;

  assert.equal(calculo.valorIss, 85);
  assert.equal(calculo.retemIssEfetivo, true);
  assert.equal(calculo.totalRetencoes, 85);
  assert.match(texto, /ISSQN:<\/b> <b>HAVERÁ RETENÇÃO NA FONTE<\/b>/);
});

test('despacho discrimina retenção e líquido a pagar sem incluir conclusão sobre adiantamento', () => {
  const formData: FiscalFormData = {
    ...formDataBase,
    tipoObjeto: 'bens',
    regimeTributario: 'lucro',
    aliquotaIrrf: 1.2,
    servicoSujeitoCppMei: false,
  };
  const despacho = gerarTextoDespacho(formData, calcularFiscal(formData));
  const texto = despacho.html.replace(/\u00a0/g, ' ');

  assert.match(texto, /Tributos retidos na fonte/);
  assert.match(texto, /- R\$ 12,00/);
  assert.match(texto, /R\$ 988,00/);
  assert.doesNotMatch(texto, /NÃO É SUFICIENTE|É SUFICIENTE|Saldo do Adiantamento/);
});

test('desconto de ICMS não gera orientação para revisar o valor do adiantamento', () => {
  const formData: FiscalFormData = {
    ...formDataBase,
    tipoObjeto: 'bens',
    regimeTributario: 'lucro',
    valorDescontoIcms: 100,
    possuiSt: false,
    servicoSujeitoCppMei: false,
  };
  const texto = gerarTextoDespacho(formData, calcularFiscal(formData)).html.replace(/\u00a0/g, ' ');

  assert.match(texto, /Abatimentos aplicados diretamente na nota/);
  assert.match(texto, /R\$ 900,00/);
  assert.doesNotMatch(
    texto,
    /suficiente|insuficiente|revis.{0,30}adiantamento|saldo restante|déficit|sobra excessiva/i,
  );
});
