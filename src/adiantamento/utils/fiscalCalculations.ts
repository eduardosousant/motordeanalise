/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FiscalFormData, CalculoFiscalResultado, ItemDeducao } from '../types/fiscal';
import { formatarMoeda } from './formatters';

export function calcularFiscal(data: FiscalFormData): CalculoFiscalResultado {
  const ehServico = data.tipoObjeto === 'servico';
  const valorBruto = Math.max(0, data.valorTotal);
  const valorSolicitado = Math.max(0, data.valorSolicitado ?? data.custoEstimado ?? 0);

  let totalRetencoes = 0;
  let totalAbatimentos = 0;
  const retencoesDetalhadas: ItemDeducao[] = [];
  const abatimentosDetalhados: ItemDeducao[] = [];
  const deducoesDetalhadas: ItemDeducao[] = [];

  // 1. IRRF (Lucro Real ou Presumido) — RETENÇÃO NA FONTE
  let valorIrrfApurado = 0;
  let retemIrrfEfetivo = false;
  let motivoDispensaIrrf = '';

  if (data.suprimentoFundos && data.regimeTributario === 'lucro') {
    motivoDispensaIrrf =
      'Dispensa por pagamento realizado por meio de Suprimento de Fundos.';
  } else if (data.regimeTributario === 'lucro') {
    if (data.metodoIrrf === 'aliquota') {
      valorIrrfApurado = valorBruto * (Math.max(0, data.aliquotaIrrf) / 100);
    } else {
      valorIrrfApurado = Math.max(0, data.valorIrrfFixo);
    }

    if (valorIrrfApurado >= 10.0) {
      retemIrrfEfetivo = true;
      totalRetencoes += valorIrrfApurado;
      const itemIrrf: ItemDeducao = {
        nome: 'IRRF (Imposto de Renda Retido na Fonte)',
        baseLegal: 'IN RFB nº 1.234/2012 e IN RFB nº 2.145/2023',
        valor: valorIrrfApurado,
        descricao: data.metodoIrrf === 'aliquota'
          ? `Alíquota de ${data.aliquotaIrrf.toFixed(2)}% sobre o valor bruto (DAR estadual)`
          : 'Valor fixo informado para retenção (DAR estadual)',
      };
      retencoesDetalhadas.push(itemIrrf);
      deducoesDetalhadas.push(itemIrrf);
    } else if (valorIrrfApurado > 0) {
      motivoDispensaIrrf = `Valor calculado (${formatarMoeda(valorIrrfApurado)}) é inferior a R$ 10,00 (dispensa legal pelo art. 67 da Lei nº 9.430/1996).`;
    }
  }

  // 2. INSS (Serviços) — RETENÇÃO NA FONTE
  let valorInss = 0;
  let retemInssEfetivo = false;
  if (ehServico && data.retemInss && data.regimeTributario !== 'mei') {
    valorInss = valorBruto * 0.11;
    retemInssEfetivo = true;
    totalRetencoes += valorInss;
    const itemInss: ItemDeducao = {
      nome: 'INSS (Retenção Previdenciária de 11%)',
      baseLegal: 'IN RFB nº 2.110/2022',
      valor: valorInss,
      descricao: '11% retido na fonte para recolhimento via DARF',
    };
    retencoesDetalhadas.push(itemInss);
    deducoesDetalhadas.push(itemInss);
  }

  // 3. ISSQN (Serviços) — RETENÇÃO NA FONTE
  let valorIss = 0;
  let retemIssEfetivo = false;
  if (ehServico && data.retemIss && data.valorIss > 0) {
    valorIss = data.valorIss;
    retemIssEfetivo = true;
    totalRetencoes += valorIss;
    const itemIss: ItemDeducao = {
      nome: 'ISSQN (Imposto Sobre Serviços de Qualquer Natureza)',
      baseLegal: `LC 116/2003 - Município de ${data.municipioIss || 'Competência'}`,
      valor: valorIss,
      descricao: `Retenção na fonte para recolhimento via DAM municipal (${data.municipioIss || 'competência'})`,
    };
    retencoesDetalhadas.push(itemIss);
    deducoesDetalhadas.push(itemIss);
  }

  // 4. ICMS (Bens / Mercadorias em Lucro Real/Presumido sem ST) — ABATIMENTO EM NOTA (SEM GUIA)
  let valorDescontoIcms = 0;
  if (!ehServico && data.regimeTributario === 'lucro' && !data.possuiSt && data.valorDescontoIcms > 0) {
    valorDescontoIcms = data.valorDescontoIcms;
    totalAbatimentos += valorDescontoIcms;
    const itemIcms: ItemDeducao = {
      nome: 'Desconto de ICMS (Abatimento / Desoneração na Nota)',
      baseLegal: 'RICMS-MT / Legislação Estadual',
      valor: valorDescontoIcms,
      descricao: 'Abatimento direto no preço da mercadoria faturada. NÃO gera recolhimento de DAR pelo órgão.',
    };
    abatimentosDetalhados.push(itemIcms);
    deducoesDetalhadas.push(itemIcms);
  }

  // 5. Encargo Patronal Previdenciário (MEI CPP 20% - art. 18-B da LC 123/2006)
  let valorCppPatronal = 0;
  if (ehServico && data.regimeTributario === 'mei' && data.servicoSujeitoCppMei) {
    valorCppPatronal = valorBruto * 0.20;
  }

  const totalDeducoes = totalAbatimentos + totalRetencoes;
  const valorFaturadoAposAbatimento = Math.max(0, valorBruto - totalAbatimentos);
  const valorLiquido = Math.max(0, valorBruto - totalDeducoes);

  return {
    valorBruto,
    valorSolicitado,
    valorIrrfApurado,
    retemIrrfEfetivo,
    motivoDispensaIrrf,
    valorInss,
    retemInssEfetivo,
    valorIss,
    retemIssEfetivo,
    valorDescontoIcms,
    valorCppPatronal,
    totalAbatimentos,
    totalRetencoes,
    valorFaturadoAposAbatimento,
    totalDeducoes,
    valorLiquido,
    abatimentosDetalhados,
    retencoesDetalhadas,
    deducoesDetalhadas,
  };
}
