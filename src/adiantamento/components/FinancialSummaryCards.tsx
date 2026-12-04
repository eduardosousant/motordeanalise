/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CalculoFiscalResultado } from '../types/fiscal';
import { formatarMoeda } from '../utils/formatters';
import { ArrowDownRight, ReceiptText, ShieldCheck, Wallet } from 'lucide-react';

interface FinancialSummaryCardsProps {
  calculo: CalculoFiscalResultado;
}

export const FinancialSummaryCards: React.FC<FinancialSummaryCardsProps> = ({ calculo }) => {
  const possuiCpp = Boolean(calculo.valorCppPatronal && calculo.valorCppPatronal > 0);

  return (
    <div className="space-y-4 w-full" id="resumo-financeiro">
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${possuiCpp ? 'lg:grid-cols-4 xl:grid-cols-5' : 'lg:grid-cols-4'} gap-3.5 w-full`}>
        {/* Valor bruto da nota */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Valor Bruto</span>
            <ReceiptText className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 font-mono-tabular tracking-tight">
            {formatarMoeda(calculo.valorBruto)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Valor informado na nota fiscal
          </div>
        </div>

        {/* Abatimentos aplicados diretamente no valor faturado */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Abatimentos na Nota</span>
            <ArrowDownRight className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-600 font-mono-tabular tracking-tight">
            {calculo.totalAbatimentos > 0 ? `- ${formatarMoeda(calculo.totalAbatimentos)}` : 'R$ 0,00'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Faturado após abatimentos: {formatarMoeda(calculo.valorFaturadoAposAbatimento)}
          </div>
        </div>

        {/* Tributos retidos na fonte */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Tributos Retidos na Fonte</span>
            <ArrowDownRight className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-600 font-mono-tabular tracking-tight">
            {calculo.totalRetencoes > 0 ? `- ${formatarMoeda(calculo.totalRetencoes)}` : 'R$ 0,00'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {calculo.retencoesDetalhadas.length > 0
              ? `${calculo.retencoesDetalhadas.length} retenção(ões) para recolhimento`
              : 'Sem retenções calculadas'}
          </div>
        </div>

        {/* Valor líquido a pagar ao fornecedor */}
        <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-xs hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Líquido ao Fornecedor</span>
            <ReceiptText className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 font-mono-tabular tracking-tight">
            {formatarMoeda(calculo.valorLiquido)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Depósito bancário efetivo ao fornecedor
          </div>
        </div>

        {possuiCpp && (
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-amber-900 font-semibold mb-1.5">
              <span>CPP Patronal (encargo separado)</span>
              <Wallet className="w-4 h-4 text-amber-700" />
            </div>
            <div className="text-xl sm:text-2xl font-bold text-amber-900 font-mono-tabular tracking-tight">
              + {formatarMoeda(calculo.valorCppPatronal || 0)}
            </div>
            <div className="text-xs text-amber-800 mt-1">
              Encargo do contratante, se aplicável; não é retenção na nota
            </div>
          </div>
        )}
      </div>

      <div className="text-xs text-slate-500 flex items-center gap-1.5">
        <Wallet className="w-3.5 h-3.5" />
        Valor informado para adiantamento (referência): {formatarMoeda(calculo.valorSolicitado)}
      </div>

      {/* Detalhamento separado: Abatimentos x Retenções */}
      {(calculo.abatimentosDetalhados.length > 0 || calculo.retencoesDetalhadas.length > 0) && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-blue-900" />
              <span>Discriminação Fiscal: Abatimentos em Nota vs Retenções Tributárias</span>
            </div>
            <div className="text-[11px] text-slate-500 font-mono-tabular">
              Total de abatimentos e retenções: - {formatarMoeda(calculo.totalDeducoes)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Bloco 1: Abatimentos / Descontos (Sem DAR) */}
            {calculo.abatimentosDetalhados.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                  <span>Abatimentos Comerciais / Fiscais na Nota (Sem Guia / DAR)</span>
                </div>
                {calculo.abatimentosDetalhados.map((item, idx) => (
                  <div key={idx} className="bg-white border border-purple-200/80 rounded-lg p-2.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{item.nome}</span>
                      <span className="text-purple-700 font-mono-tabular font-bold">
                        - {formatarMoeda(item.valor)}
                      </span>
                    </div>
                    <div className="text-slate-500 text-[11px] mt-0.5">{item.baseLegal}</div>
                    <div className="text-slate-600 text-[11px] mt-0.5">{item.descricao}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Bloco 2: Retenções Tributárias (Com DAR/DAM) */}
            {calculo.retencoesDetalhadas.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-600"></span>
                  <span>Retenções Tributárias na Fonte (Com Recolhimento de Guias)</span>
                </div>
                {calculo.retencoesDetalhadas.map((item, idx) => (
                  <div key={idx} className="bg-white border border-amber-200/80 rounded-lg p-2.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{item.nome}</span>
                      <span className="text-amber-700 font-mono-tabular font-bold">
                        - {formatarMoeda(item.valor)}
                      </span>
                    </div>
                    <div className="text-slate-500 text-[11px] mt-0.5">{item.baseLegal}</div>
                    <div className="text-slate-600 text-[11px] mt-0.5">{item.descricao}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
