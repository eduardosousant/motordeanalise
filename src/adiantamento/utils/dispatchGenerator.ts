/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FiscalFormData, CalculoFiscalResultado, ItemDeducao } from '../types/fiscal';
import { formatarMoeda, htmlParaTextoLimpo } from './formatters';

const INTRODUCAO_PARECER =
  'Este parecer limita-se à conferência da conformidade tributária, das alíquotas aplicáveis e dos cálculos de retenção na fonte do orçamento apresentado, e <b>não constitui aprovação do mérito da contratação</b> — a escolha do modelo de contratação e a condução do processo seguem sob a responsabilidade da área requisitante e do ordenador de despesas.';

const FECHO_RESSALVA =
  'Ressalta-se: a assinatura deste parecer não implica aprovação da legalidade da contratação, competindo essa avaliação ao ordenador de despesas.';

/**
 * Escapa caracteres HTML especiais vindos de campos livres do formulário.
 */
function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Gera a Seção 4: Fundamentação Legal e Referências Normativas aplicáveis ao caso concreto,
 * permitindo que o usuário inclua também legislações complementares ou personalizadas.
 */
function gerarFundamentacaoLegal(
  formData: FiscalFormData,
  calc: CalculoFiscalResultado
): string {
  const ehServico = formData.tipoObjeto === 'servico';
  const itensLegais: string[] = [];

  // 1. IRRF (Geral para órgãos públicos estaduais)
  if (formData.suprimentoFundos) {
    itensLegais.push(
      '• <b>IRRF (Aquisição por Suprimento de Fundos):</b> Dispensa da retenção na fonte nos termos do art. 4º, inciso XXI, da IN RFB nº 1.234/2012, c/c arts. 45 a 47 do Decreto nº 93.872/1986.'
    );
  } else {
    itensLegais.push(
      '• <b>IRRF (Imposto de Renda na Fonte):</b> Instrução Normativa RFB nº 1.234/2012, alterada pela Instrução Normativa RFB nº 2.145/2023 (retenção ampla em pagamentos efetuados por órgãos e autarquias estaduais).'
    );
  }

  // Dispensa de IRRF inferior a R$ 10,00
  if (!formData.suprimentoFundos && formData.regimeTributario === 'lucro' && !calc.retemIrrfEfetivo) {
    itensLegais.push(
      '• <b>Dispensa de IRRF &lt; R$ 10,00:</b> Lei Federal nº 9.430/1996, art. 67 (veda a utilização de DARF para valor inferior a dez reais).'
    );
  }

  // 2. Regime Tributário (Simples Nacional ou MEI)
  if (formData.regimeTributario === 'simples' || formData.regimeTributario === 'mei') {
    itensLegais.push(
      '• <b>Regime Tributário Simplificado:</b> Lei Complementar Federal nº 123/2006 (Estatuto Nacional da ME e EPP) e art. 4º, inciso XI, da IN RFB nº 1.234/2012 (dispensa de retenção na fonte para optantes).'
    );
  }

  // 2.1 MEI - Ocupações Permitidas e Enquadramento CGSN
  if (formData.regimeTributario === 'mei') {
    itensLegais.push(
      '• <b>Ocupações Permitidas ao MEI:</b> Anexo XI da Resolução CGSN nº 140, de 22 de maio de 2018 (arts. 100 e 101, § 1º, inciso I, § 2º) — Tabelas A e B (relação de atividades e ocupações autorizadas ao Microempreendedor Individual).'
    );
  }

  // 3. MEI com encargo patronal (CPP 20%)
  if (ehServico && formData.regimeTributario === 'mei' && formData.servicoSujeitoCppMei) {
    itensLegais.push(
      '• <b>CPP Patronal MEI (20%):</b> Art. 18-B da Lei Complementar nº 123/2006 c/c art. 201 da Instrução Normativa RFB nº 2.110/2022 (obrigatoriedade de recolhimento da cota patronal previdenciária pelo contratante).'
    );
  }

  // 4. INSS 11% sobre serviços
  if (ehServico && (calc.retemInssEfetivo || formData.retemInss)) {
    itensLegais.push(
      '• <b>INSS (Retenção Previdenciária):</b> Lei Federal nº 8.212/1991, art. 31, e Instrução Normativa RFB nº 2.110/2022 (retenção de 11% sobre o valor bruto da cessão de mão de obra / prestação de serviços).'
    );
  }

  // 5. ISSQN sobre serviços
  if (ehServico) {
    const municipioSafe = formData.municipioIss ? escaparHtml(formData.municipioIss) : '';
    itensLegais.push(
      `• <b>ISSQN (Imposto Sobre Serviços):</b> Lei Complementar Federal nº 116/2003 (critérios de incidência e local da prestação) e Código Tributário do Município de ${municipioSafe ? `<b>${municipioSafe}</b>` : 'competência'}.`
    );
  }

  // 6. ICMS (Bens / Mercadorias)
  if (!ehServico) {
    if (formData.valorDescontoIcms > 0) {
      itensLegais.push(
        '• <b>ICMS (Desoneração para Órgãos Públicos):</b> Regulamento do ICMS do Estado de Mato Grosso (RICMS-MT) e Convênio ICMS nº 26/2003 c/c Convênio ICMS nº 73/2004 (desconto obrigatório no preço equivalente ao imposto dispensado nas vendas à Administração Pública, sem recolhimento de DAR).'
      );
    } else {
      itensLegais.push(
        '• <b>ICMS (Circulação de Mercadorias):</b> Lei Complementar Federal nº 87/1996 (Lei Kandir) e Regulamento do ICMS do Estado de Mato Grosso (RICMS-MT).'
      );
    }
  }

  // 7. Consulta e Classificação Nacional de Atividades Econômicas (CNAE / CONCLA - IBGE)
  itensLegais.push(
    '• <b>Consulta e Enquadramento de CNAE:</b> Comissão Nacional de Classificação — CONCLA / IBGE (disponível em: https://concla.ibge.gov.br/busca-online-cnae.html).'
  );

  // 8. Legislação Complementar / Personalizada informada pelo usuário no formulário
  if (formData.legislacaoPersonalizada && formData.legislacaoPersonalizada.trim()) {
    const linhasCustom = formData.legislacaoPersonalizada
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    for (const linha of linhasCustom) {
      const linhaSafe = escaparHtml(linha);
      const linhaFormatada = linhaSafe.startsWith('•')
        ? linhaSafe
        : `• <b>Legislação Complementar:</b> ${linhaSafe}`;
      itensLegais.push(linhaFormatada);
    }
  }

  return `<br><b>4. BASE LEGAL E REFERÊNCIAS NORMATIVAS</b><br>${itensLegais.join('<br>')}<br><br>`;
}

/**
 * Apresenta o escopo do resumo tributário sem avaliar a suficiência do adiantamento.
 */
function gerarOrientacoesSimples(
  formData: FiscalFormData
): string {
  const ehServico = formData.tipoObjeto === 'servico';
  const temCppMei =
    ehServico && formData.regimeTributario === 'mei' && formData.servicoSujeitoCppMei;
  const notaFiscal = ehServico ? 'NFS-e' : 'NF-e';

  return `<i>Esta análise discrimina os valores da ${notaFiscal}: valor bruto, abatimentos aplicados diretamente na nota, tributos retidos na fonte e valor líquido a pagar. Não avalia a suficiência do valor informado para adiantamento.</i>${
    temCppMei
      ? '<br><br>A CPP Patronal está apresentada separadamente como encargo potencial do contratante, conforme o enquadramento informado; não compõe as retenções nem reduz o valor líquido da nota.'
      : ''
  }<br><br>`;
}

/**
 * Monta a tabela HTML limpa de Síntese dos Valores para a Seção 2,
 * com respiro visual entre colunas e omissão de linhas redundantes quando não há retenção/abatimento.
 */
function gerarTabelaSinteseValores(
  formData: FiscalFormData,
  calc: CalculoFiscalResultado
): string {
  const ehServico = formData.tipoObjeto === 'servico';
  const valorFormatado = formatarMoeda(calc.valorBruto);
  const totalAbatimentosFmt = formatarMoeda(calc.totalAbatimentos);
  const valorFaturadoFmt = formatarMoeda(calc.valorFaturadoAposAbatimento);
  const totalRetencoesFmt = formatarMoeda(calc.totalRetencoes);
  const valorLiquidoFmt = formatarMoeda(calc.valorLiquido);

  const temCppMei = Boolean(
    ehServico && formData.regimeTributario === 'mei' && formData.servicoSujeitoCppMei
  );
  const temRetencao = calc.totalRetencoes > 0;

  const linhas: Array<{ desc: string; valor: string; obs: string }> = [
    {
      desc: ehServico ? 'Valor Bruto da Nota' : 'Valor Bruto dos Produtos',
      valor: valorFormatado,
      obs: 'Valor bruto informado no documento fiscal',
    },
    {
      desc: 'Abatimentos aplicados diretamente na nota',
      valor: calc.totalAbatimentos > 0 ? `- ${totalAbatimentosFmt}` : 'R$ 0,00',
      obs: calc.totalAbatimentos > 0
        ? 'Desoneração aplicada no faturamento, sem guia de recolhimento'
        : 'Nenhum abatimento informado',
    },
    {
      desc: '<b>Valor faturado após abatimentos</b>',
      valor: `<b>${valorFaturadoFmt}</b>`,
      obs: 'Valor bruto após abatimentos aplicados na nota',
    },
    {
      desc: 'Tributos retidos na fonte',
      valor: temRetencao ? `- ${totalRetencoesFmt}` : 'R$ 0,00',
      obs: temRetencao
        ? 'IRRF, INSS e/ou ISSQN, conforme valores informados'
        : formData.suprimentoFundos
        ? 'Sem retenções calculadas nesta operação'
        : 'Sem retenções calculadas',
    },
    {
      desc: '<b>Valor líquido a pagar ao fornecedor</b>',
      valor: `<b>${valorLiquidoFmt}</b>`,
      obs: 'Valor bruto menos abatimentos e retenções calculadas',
    },
  ];

  if (temCppMei) {
    linhas.push({
      desc: 'CPP Patronal — encargo separado',
      valor: `+ ${formatarMoeda(calc.valorCppPatronal || 0)}`,
      obs: 'Encargo potencial do contratante; não é retenção na nota',
    });
  }

  const rowsHtml = linhas
    .map(
      (l) => `<tr>
<td style="padding:5px 16px 5px 4px;border-bottom:1px solid #e5e7eb;text-align:left;">${l.desc}</td>
<td style="padding:5px 24px 5px 12px;border-bottom:1px solid #e5e7eb;text-align:right;white-space:nowrap;">${l.valor}</td>
<td style="padding:5px 4px 5px 16px;border-bottom:1px solid #e5e7eb;text-align:left;">${l.obs}</td>
</tr>`
    )
    .join('');

  return `<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:8px 0 12px 0;">
<thead>
<tr>
<th style="padding:6px 16px 6px 4px;border-bottom:2px solid #9ca3af;text-align:left;">Descrição</th>
<th style="padding:6px 24px 6px 12px;border-bottom:2px solid #9ca3af;text-align:right;white-space:nowrap;">Valor</th>
<th style="padding:6px 4px 6px 16px;border-bottom:2px solid #9ca3af;text-align:left;">Observação</th>
</tr>
</thead>
<tbody>
${rowsHtml}
</tbody>
</table><br>`;
}

export function gerarTextoDespacho(
  formData: FiscalFormData,
  calc: CalculoFiscalResultado
): { html: string; plainText: string } {
  const ehServico = formData.tipoObjeto === 'servico';
  const regimeNome =
    formData.regimeTributario === 'simples'
      ? 'Simples Nacional'
      : formData.regimeTributario === 'mei'
      ? 'MEI'
      : 'Lucro Real ou Presumido';

  const valorFormatado = formatarMoeda(calc.valorBruto);
  const valorSolicitadoFmt = formatarMoeda(calc.valorSolicitado);
  const totalAbatimentosFmt = formatarMoeda(calc.totalAbatimentos);
  const totalRetencoesFmt = formatarMoeda(calc.totalRetencoes);
  const valorFaturadoFmt = formatarMoeda(calc.valorFaturadoAposAbatimento);
  const valorLiquidoFmt = formatarMoeda(calc.valorLiquido);

  const municipioSafe = formData.municipioIss ? escaparHtml(formData.municipioIss) : 'competência';
  const cnaeCodigoSafe = formData.cnaeCodigo ? escaparHtml(formData.cnaeCodigo) : '';
  const cnaeDescricaoSafe = formData.cnaeDescricao ? escaparHtml(formData.cnaeDescricao) : '';
  const itemLcSafe = formData.itemLc ? escaparHtml(formData.itemLc) : '14.01';
  const lcDescricaoSafe = formData.lcDescricao ? escaparHtml(formData.lcDescricao) : 'Prestação de serviços';

  const analiseTributaria =
    '• A composição informa separadamente o valor líquido destinado ao fornecedor e os valores retidos na fonte para recolhimento, quando aplicáveis. Abatimentos aplicados diretamente na nota e encargos patronais são apresentados à parte.';

  // Cabeçalho de identificação
  let cabecalhoId = '';
  if (formData.fornecedor || formData.cnpj || formData.responsavel) {
    const linhas = [];
    linhas.push(`• <b>Fornecedor:</b> ${formData.fornecedor ? escaparHtml(formData.fornecedor) : 'Não informado'}`);
    linhas.push(`• <b>CNPJ:</b> ${formData.cnpj ? escaparHtml(formData.cnpj) : 'Não informado'}`);
    linhas.push(`• <b>Servidor Responsável:</b> ${formData.responsavel ? escaparHtml(formData.responsavel) : 'Não informado'}`);
    linhas.push(`• <b>Valor informado para adiantamento (referência):</b> <b>${valorSolicitadoFmt}</b>`);
    cabecalhoId = linhas.join('<br>') + '<br><br>';
  }

  // Validação Cadastral (CNAE)
  let alertaCnaeFornecedor = '';
  let alertaCnaeResponsavel = '';
  if (formData.statusCadastro === 'atualizacao') {
    alertaCnaeFornecedor = `<b>⚠️ ATENÇÃO - ATUALIZAÇÃO CADASTRAL PRÉVIA OBRIGATÓRIA:</b> Antes de emitir a nota fiscal, a empresa deve incluir obrigatoriamente no seu cartão CNPJ da Receita Federal o CNAE <b>${cnaeCodigoSafe || 'específico'}</b> (<i>${cnaeDescricaoSafe || 'atividade correspondente'}</i>). Notas emitidas sem o CNAE correspondente poderão ser rejeitadas.`;
    alertaCnaeResponsavel = `• <b>Validação Cadastral:</b> Pendente de atualização. O fornecedor precisa incluir o CNAE <b>${cnaeCodigoSafe || 'específico'}</b> (<i>${cnaeDescricaoSafe || 'atividade correspondente'}</i>) no cartão CNPJ antes de faturar.`;
  } else {
    alertaCnaeFornecedor = `<b>Cadastro Fiscal:</b> Regular. Autorizado pelo CNAE <b>${cnaeCodigoSafe || 'informado'}</b> — <i>${cnaeDescricaoSafe || 'atividade autorizada'}</i>.`;
    alertaCnaeResponsavel = `• <b>Validação Cadastral:</b> Regularizada. Enquadramento compatível no CNAE <b>${cnaeCodigoSafe || 'informado'}</b> (<i>${cnaeDescricaoSafe || 'atividade autorizada'}</i>).`;
  }

  // IRRF
  let irrfExplicacaoFornecedor = '';
  let irrfExplicacaoResponsavel = '';
  let irrfNota = '';
  if (formData.suprimentoFundos) {
    irrfExplicacaoFornecedor = `<b>IRRF e Contribuições:</b> <b>SEM RETENÇÃO NA FONTE.</b> Aquisição realizada por Suprimento de Fundos.`;
    irrfExplicacaoResponsavel = `• <b>IRRF e Demais Tributos:</b> Sem retenção na fonte por se tratar de aquisição via Suprimento de Fundos (art. 4º, XXI, da IN RFB nº 1.234/2012).`;
  } else if (formData.regimeTributario === 'simples' || formData.regimeTributario === 'mei') {
    irrfExplicacaoFornecedor = `<b>IRRF:</b> <b>SEM RETENÇÃO.</b> Dispensada legalmente pelo enquadramento no <b>${regimeNome}</b> (art. 4º, XI, da IN RFB nº 1.234/2012 e LC nº 123/2006).`;
    irrfExplicacaoResponsavel = `• <b>IRRF:</b> Sem retenção (empresa optante pelo <b>${regimeNome}</b>).`;
  } else if (calc.retemIrrfEfetivo) {
    const valIrrfFmt = formatarMoeda(calc.valorIrrfApurado);
    irrfExplicacaoFornecedor = `<b>IRRF:</b> <b>HAVERÁ RETENÇÃO NA FONTE</b> no valor de <b>${valIrrfFmt}</b> (art. 2º-A da IN RFB nº 1.234/2012 / IN RFB nº 2.145/2023).`;
    irrfExplicacaoResponsavel = `• <b>IRRF:</b> Retido na fonte no valor de <b>${valIrrfFmt}</b>.`;
    irrfNota = `Inserir no campo de observações da nota: <i>"Retenção de IRRF de ${valIrrfFmt}, conforme a IN RFB nº 1.234/2012 e alterações. Imposto retido a ser recolhido ao Tesouro Estadual."</i>`;
  } else {
    irrfExplicacaoFornecedor = `<b>IRRF:</b> <b>RETENÇÃO DISPENSADA.</b> O valor calculado (${formatarMoeda(calc.valorIrrfApurado)}) é inferior a R$ 10,00 (art. 67 da Lei nº 9.430/1996).`;
    irrfExplicacaoResponsavel = `• <b>IRRF:</b> Retenção dispensada (valor apurado inferior ao teto de R$ 10,00).`;
  }

  // Texto obrigatório nos Dados Adicionais (exclusivo da Seção 3 — Fornecedor)
  const construirBlocoDadosAdicionais = (): string => {
    const trechos: string[] = [];

    if (formData.regimeTributario === 'simples') {
      trechos.push(
        'DOCUMENTO EMITIDO POR EMPRESA OPTANTE PELO SIMPLES NACIONAL. NÃO GERA DIREITO A CRÉDITO FISCAL DE IPI. DISPENSADA A RETENÇÃO NA FONTE DE IRRF, CSLL, PIS E COFINS, NOS TERMOS DO ART. 4º, INCISO XI DA INSTRUÇÃO NORMATIVA RFB Nº 1.234/2012 E DO ART. 13 DA LEI COMPLEMENTAR Nº 123/2006.'
      );
    } else if (formData.regimeTributario === 'mei') {
      trechos.push(
        'DOCUMENTO EMITIDO POR MICROEMPREENDEDOR INDIVIDUAL (MEI), OPTANTE PELO SIMEI NOS TERMOS DA LEI COMPLEMENTAR Nº 123/2006. DISPENSADA A RETENÇÃO NA FONTE DE IRRF, CSLL, PIS E COFINS (ART. 4º, INCISO XI, DA IN RFB Nº 1.234/2012).'
      );
    } else if (formData.suprimentoFundos) {
      trechos.push(
        'Aquisição realizada por meio de Suprimento de Fundos. Dispensada a retenção na fonte do Imposto de Renda (IRRF) e das contribuições sociais (CSLL, PIS/Pasep e Cofins), nos termos do art. 4º, inciso XXI, da Instrução Normativa RFB nº 1.234/2012, c/c arts. 45 a 47 do Decreto nº 93.872/1986.'
      );
    }

    if (!ehServico && !formData.possuiSt && formData.valorDescontoIcms > 0 && formData.regimeTributario === 'lucro') {
      trechos.push(
        'Desconto de ICMS aplicado nos termos do Convênio ICMS nº 26/2003 c/c Convênio ICMS nº 73/2004 e RICMS-MT, sem recolhimento de DAR pelo adquirente.'
      );
    }

    if (trechos.length === 0) return '';

    const tipoDoc = ehServico ? 'NFS-e' : 'NF-e';
    return `<br><b>Texto obrigatório nos Dados Adicionais da ${tipoDoc}:</b><br><i>"${trechos.join(' ')}"</i><br>`;
  };

  let htmlResult = '';

  if (ehServico) {
    // INSS & ISSQN para Serviços
    let prevExplicacaoFornecedor = '';
    let prevExplicacaoResponsavel = '';
    let prevNota = '';
    const valorCppCalc = calc.valorCppPatronal || calc.valorBruto * 0.2;
    const valorCppFmt = formatarMoeda(valorCppCalc);

    if (formData.regimeTributario === 'mei' && formData.servicoSujeitoCppMei) {
      prevExplicacaoFornecedor = `<b>INSS Prestador (MEI):</b> <b>NÃO HÁ DESCONTO NA NOTA.</b> A CPP Patronal, quando aplicável, é calculada separadamente como encargo do contratante (<b>${valorCppFmt}</b>), conforme enquadramento informado.`;
      prevExplicacaoResponsavel = `• <b>CPP Patronal (MEI):</b> Valor calculado à parte (<b>${valorCppFmt}</b>) como encargo potencial do contratante, conforme enquadramento informado; não é retenção na nota.`;
    } else if (formData.regimeTributario === 'mei') {
      prevExplicacaoFornecedor = `<b>INSS Prestador:</b> <b>NÃO HÁ RETENÇÃO NEM ENCARGO</b> (art. 18-B, § 1º, da LC 123/2006).`;
      prevExplicacaoResponsavel = `• <b>INSS:</b> Sem retenção para MEI.`;
    } else if (calc.retemInssEfetivo) {
      const valInssFmt = formatarMoeda(calc.valorInss);
      prevExplicacaoFornecedor = `<b>INSS:</b> <b>HAVERÁ RETENÇÃO de 11%</b> (${valInssFmt}) na fonte (IN RFB nº 2.110/2022).`;
      prevExplicacaoResponsavel = `• <b>INSS:</b> Retido 11% (<b>${valInssFmt}</b>).`;
      prevNota = 'Destacar no campo próprio da NFS-e a retenção de 11% de INSS.';
    } else {
      prevExplicacaoFornecedor = `<b>INSS:</b> <b>NÃO HÁ RETENÇÃO NA FONTE.</b>`;
      prevExplicacaoResponsavel = `• <b>INSS:</b> Sem retenção na fonte.`;
      prevNota = 'Não destacar retenção de INSS na NFS-e.';
    }

    let issExplicacaoFornecedor = '';
    let issExplicacaoResponsavel = '';
    let issNota = '';
    if (calc.retemIssEfetivo) {
      if (formData.valorIss > 0) {
        issExplicacaoFornecedor = `<b>ISSQN:</b> <b>HAVERÁ RETENÇÃO NA FONTE</b> no valor de <b>${formatarMoeda(formData.valorIss)}</b>, a ser recolhido pelo órgão à Prefeitura de <b>${municipioSafe}</b>.`;
      } else {
        issExplicacaoFornecedor = `<b>ISSQN:</b> <b>HAVERÁ RETENÇÃO NA FONTE</b> (valor a ser apurado conforme alíquota local), a ser recolhido pelo órgão à Prefeitura de <b>${municipioSafe}</b>.`;
      }
      issExplicacaoResponsavel = `• <b>ISSQN:</b> Retido na fonte para o município de <b>${municipioSafe}</b>.`;
      issNota = `Informar no corpo da nota que o ISSQN será retido na fonte para o município de ${municipioSafe}.`;
    } else if (ehServico && formData.retemIss && !calc.retemIssEfetivo) {
      issExplicacaoFornecedor = `<b>ISSQN:</b> <b>HAVERÁ RETENÇÃO NA FONTE</b> (valor a ser apurado conforme alíquota local), a ser recolhido pelo órgão à Prefeitura de <b>${municipioSafe}</b>.`;
      issExplicacaoResponsavel = `• <b>ISSQN:</b> Retido na fonte (<b>${municipioSafe}</b>) — valor a apurar conforme alíquota municipal.`;
      issNota = `Informar no corpo da nota que o ISSQN será retido na fonte para o município de ${municipioSafe}.`;
    } else {
      issExplicacaoFornecedor = `<b>ISSQN:</b> <b>SEM RETENÇÃO NA FONTE.</b> O recolhimento compete integralmente ao prestador.`;
      issExplicacaoResponsavel = `• <b>ISSQN:</b> Sem retenção na fonte.`;
      issNota = 'Emitir NFS-e com incidência normal ou devida no município sede da empresa.';
    }

    const explicacaoRetencoesFornecedorServicos =
      calc.totalDeducoes > 0
        ? `<br><i>Nota sobre retenções: o valor líquido repassado é inferior ao valor bruto da NFS-e porque a Autarquia atua como substituta tributária por força de lei, recolhendo os tributos retidos diretamente aos cofres públicos em nome do prestador (quitação tributária, não desconto comercial).</i><br>`
        : '';

    const blocoDadosAdicionais = construirBlocoDadosAdicionais();

    htmlResult = `Prezados,<br><br>
${INTRODUCAO_PARECER}<br><br>
${cabecalhoId}<b>1. ESCOPO DA ANÁLISE TRIBUTÁRIA</b><br><br>
${gerarOrientacoesSimples(formData)}<b>2. MEMÓRIA DE CÁLCULO E ANÁLISE TRIBUTÁRIA</b><br><br>
<b>Síntese dos Valores</b><br>
${gerarTabelaSinteseValores(formData, calc)}<b>Composição Fiscal</b><br>
${analiseTributaria}<br>${alertaCnaeResponsavel}<br>
${irrfExplicacaoResponsavel}<br>
${prevExplicacaoResponsavel}<br>
${issExplicacaoResponsavel}<br><br>
<b>3. INFORMAÇÕES AO FORNECEDOR (EMISSÃO DA NFS-e)</b><br><br>
• ${alertaCnaeFornecedor}<br>
• <b>Tipo de Nota e Natureza:</b> Prestação de Serviços — Emissão obrigatória de <b>NFS-e</b>.<br>
• <b>Regime Tributário Declarado:</b> <b>${regimeNome}</b><br>
• <b>Enquadramento Legal:</b> Item <b>${itemLcSafe}</b> da LC nº 116/2003 (<i>${lcDescricaoSafe}</i>)<br>
• <b>Valor Bruto da NFS-e:</b> <b>${valorFormatado}</b> | <b>Valor Líquido a Receber:</b> <b>${valorLiquidoFmt}</b><br>
• ${prevExplicacaoFornecedor} ${prevNota}<br>
• ${issExplicacaoFornecedor} ${issNota}<br>
• ${irrfExplicacaoFornecedor} ${irrfNota}${explicacaoRetencoesFornecedorServicos}${blocoDadosAdicionais}<br>
${gerarFundamentacaoLegal(formData, calc)}${FECHO_RESSALVA}<br><br>Qualquer dúvida, permaneço à disposição.<br><br>
Atenciosamente,`;
  } else {
    // Fornecimento de Bens / Mercadorias
    let textoTribFornecedor = '';
    let textoTribResponsavel = '';

    if (formData.regimeTributario === 'simples') {
      textoTribFornecedor = `<b>Regime Simples Nacional:</b> não destacar ICMS próprio nem reter tributos na fonte.`;
      textoTribResponsavel = `• <b>Tributação:</b> Simples Nacional (sem retenções federais ou destaque de ICMS próprio).`;
    } else if (formData.regimeTributario === 'mei') {
      textoTribFornecedor = `<b>Regime MEI:</b> não destacar ICMS nem retenções federais.`;
      textoTribResponsavel = `• <b>Tributação:</b> MEI (sem retenções federais).`;
    } else {
      if (formData.possuiSt) {
        textoTribFornecedor = `<b>ICMS:</b> Operação com Substituição Tributária (ST). Não aplicar desconto de desoneração.`;
        textoTribResponsavel = `• <b>ICMS:</b> Operação com Substituição Tributária (ST).`;
      } else if (formData.valorDescontoIcms > 0) {
        textoTribFornecedor = `<b>ICMS (RICMS-MT):</b> Mercadoria sem ST. Destacar abatimento obrigatório de <b>${formatarMoeda(formData.valorDescontoIcms)}</b> no campo próprio de desconto e nos Dados Adicionais da NF-e mod. 55. <b>Não haverá recolhimento de DAR de ICMS pelo órgão</b>, tratando-se de desoneração comercial direta no valor faturado.`;
        textoTribResponsavel = `• <b>ICMS (Desoneração):</b> Mercadoria sem Substituição Tributária (ST), sujeita ao abatimento obrigatório de <b>${formatarMoeda(formData.valorDescontoIcms)}</b> diretamente no preço da NF-e. O órgão <b>não</b> emite nem recolhe DAR de ICMS.`;
      } else {
        textoTribFornecedor = `<b>ICMS:</b> Tributação normal (sem ST). Verificar se há benefício de desoneração aplicável.`;
        textoTribResponsavel = `• <b>ICMS:</b> Tributação normal (sem ST).`;
      }
    }

    const explicacaoRetencoesFornecedorBens =
      calc.totalDeducoes > 0
        ? formData.suprimentoFundos
          ? `<br><i>Nota sobre valores: o abatimento de ICMS (desoneração) é aplicado diretamente no preço faturado da NF-e, sem emissão nem recolhimento de DAR pelo órgão. Não há retenção de IRRF nesta aquisição por Suprimento de Fundos.</i><br>`
          : `<br><i>Nota sobre valores: o valor líquido repassado pode contemplar abatimento direto de ICMS (desoneração, sem emissão de DAR) e/ou retenção de IRRF na fonte recolhida pela Autarquia em nome do fornecedor.</i><br>`
        : '';

    const blocoDadosAdicionais = construirBlocoDadosAdicionais();

    const destaqueValorFaturadoNfe =
      calc.totalAbatimentos > 0
        ? ` | <b>Valor Faturado da NF-e (com desconto ICMS):</b> <b>${valorFaturadoFmt}</b>`
        : '';

    htmlResult = `Prezados,<br><br>
${INTRODUCAO_PARECER}<br><br>
${cabecalhoId}<b>1. ESCOPO DA ANÁLISE TRIBUTÁRIA</b><br><br>
${gerarOrientacoesSimples(formData)}<b>2. MEMÓRIA DE CÁLCULO E ANÁLISE TRIBUTÁRIA</b><br><br>
<b>Síntese dos Valores</b><br>
${gerarTabelaSinteseValores(formData, calc)}<b>Composição Fiscal</b><br>
${analiseTributaria}<br>${alertaCnaeResponsavel}<br>
${textoTribResponsavel}<br>
${irrfExplicacaoResponsavel} Operação de fornecimento de mercadorias não sofre incidência de ISSQN nem retenção de INSS.<br><br>
<b>3. INFORMAÇÕES AO FORNECEDOR (EMISSÃO DA NF-e)</b><br><br>
• ${alertaCnaeFornecedor}<br>
• <b>Tipo de Nota e Natureza:</b> Fornecimento de Bens / Mercadorias — Emissão obrigatória de <b>NF-e (modelo 55)</b> com discriminação de item, marca, modelo, quantidade, valor unitário e código NCM.<br>
• <b>Regime Tributário:</b> <b>${regimeNome}</b><br>
• <b>Valor Bruto dos Produtos:</b> <b>${valorFormatado}</b>${destaqueValorFaturadoNfe} | <b>Valor Líquido a Pagar:</b> <b>${valorLiquidoFmt}</b><br>
• ${textoTribFornecedor}<br>
• ${irrfExplicacaoFornecedor} ${irrfNota}<br>
• <b>Observação:</b> Venda de mercadorias não se sujeita a ISSQN nem a retenção de INSS.${explicacaoRetencoesFornecedorBens}${blocoDadosAdicionais}<br>
${gerarFundamentacaoLegal(formData, calc)}${FECHO_RESSALVA}<br><br>Qualquer dúvida, permaneço à disposição.<br><br>
Atenciosamente,`;
  }

  return {
    html: htmlResult,
    plainText: htmlParaTextoLimpo(htmlResult),
  };
}
