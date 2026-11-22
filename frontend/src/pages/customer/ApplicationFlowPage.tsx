import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { productsApi } from '../../api/products';
import { applicationsApi } from '../../api/applications';
import { BankingProduct } from '../../types/product';
import { formatCurrency } from '../../utils/formatters';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { Alert } from '../../components/common/Alert';
import { Spinner } from '../../components/common/Spinner';
import {
  FileText,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

export const ApplicationFlowPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedProductId = searchParams.get('productId');

  const [products, setProducts] = useState<BankingProduct[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>(preselectedProductId || '');
  const [requestedAmount, setRequestedAmount] = useState<string>('');
  const [investmentGoal, setInvestmentGoal] = useState<string>('CapitalGrowth');
  const [sourceOfFunds, setSourceOfFunds] = useState<string>('EmploymentIncome');
  const [agreedTerms, setAgreedTerms] = useState<boolean>(false);

  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'form' | 'review'>('form');

  useEffect(() => {
    const loadProducts = async () => {
      setIsLoadingProducts(true);
      try {
        const data = await productsApi.getProducts();
        setProducts(data);
        if (!selectedProductId && data.length > 0) {
          const matched = preselectedProductId
            ? data.find((p) => p.id === preselectedProductId)
            : data[0];
          setSelectedProductId(matched ? matched.id : data[0].id);
          setRequestedAmount(String(matched ? matched.minimumDeposit : data[0].minimumDeposit));
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Unable to load products for application.');
      } finally {
        setIsLoadingProducts(false);
      }
    };

    loadProducts();
  }, [preselectedProductId]);

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      setRequestedAmount(String(prod.minimumDeposit));
    }
  };

  const validateForm = (): boolean => {
    setError(null);
    if (!selectedProductId) {
      setError('Please select a banking product.');
      return false;
    }

    const amount = parseFloat(requestedAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid deposit or investment amount.');
      return false;
    }

    if (selectedProduct && amount < selectedProduct.minimumDeposit) {
      setError(
        `Requested amount of ${formatCurrency(amount)} is below the required minimum deposit of ${formatCurrency(selectedProduct.minimumDeposit)} for ${selectedProduct.name}.`
      );
      return false;
    }

    return true;
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      setStep('review');
    }
  };

  const handleSubmitApplication = async () => {
    if (!agreedTerms) {
      setError('You must acknowledge the portfolio risk terms and disclosures to proceed.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await applicationsApi.submitApplication({
        productId: selectedProductId,
        requestedAmount: parseFloat(requestedAmount),
      });

      // Redirect to newly created application detail
      navigate(`/applications/${response.id}`, {
        state: {
          submittedSuccessMessage: `Application ${response.applicationNumber} has been successfully submitted to underwriting!`,
        },
      });
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to submit banking application. Please check your inputs and try again.'
      );
      setStep('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingProducts) {
    return (
      <div className="py-16">
        <Spinner size="lg" message="Loading product configurations for application..." />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm flex items-center justify-between">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded bg-sky-50 text-[#163A5F] text-[11px] font-semibold mb-1.5">
            <FileText className="w-3.5 h-3.5" />
            <span>Product Application</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            Submit Banking & Wealth Management Application
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Step {step === 'form' ? '1 of 2: Portfolio Details' : '2 of 2: Underwriting Review & Signature'}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/products')}
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          Back to Catalog
        </Button>
      </div>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {step === 'form' ? (
        <Card title="Application Parameters">
          <form onSubmit={handleProceedToReview} className="space-y-5">
            {/* Product Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select Wealth Management Product <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
                {products.map((prod) => {
                  const isSelected = prod.id === selectedProductId;
                  return (
                    <div
                      key={prod.id}
                      onClick={() => handleProductChange(prod.id)}
                      className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-[#163A5F] bg-sky-50/40 ring-1 ring-[#163A5F]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-xs text-slate-800 line-clamp-1">{prod.name}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-[#163A5F] shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Min: {formatCurrency(prod.minimumDeposit)} • APY: {prod.interestRate || 'Var'}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Requested Amount */}
            {selectedProduct && (
              <div>
                <Input
                  label={`Requested Allocation Amount (${selectedProduct.currency})`}
                  type="number"
                  step="1000"
                  min={selectedProduct.minimumDeposit}
                  value={requestedAmount}
                  onChange={(e) => setRequestedAmount(e.target.value)}
                  placeholder="e.g. 150000"
                  required
                  helperText={`Minimum required allocation for ${selectedProduct.name} is ${formatCurrency(
                    selectedProduct.minimumDeposit
                  )}.`}
                />
              </div>
            )}

            {/* Investment Goal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Primary Investment Objective"
                value={investmentGoal}
                onChange={(e) => setInvestmentGoal(e.target.value)}
                options={[
                  { value: 'CapitalGrowth', label: 'Long-Term Capital Growth' },
                  { value: 'IncomeGeneration', label: 'Fixed Capital Income & Coupon Yield' },
                  { value: 'WealthPreservation', label: 'Capital Preservation & Low Volatility' },
                  { value: 'LiquidityReserve', label: 'Operational Liquidity & Line of Credit' },
                ]}
              />

              <Select
                label="Source of Invested Funds"
                value={sourceOfFunds}
                onChange={(e) => setSourceOfFunds(e.target.value)}
                options={[
                  { value: 'EmploymentIncome', label: 'Executive Compensation / Employment' },
                  { value: 'BusinessProfits', label: 'Business Ownership Distributions' },
                  { value: 'PortfolioLiquidation', label: 'Marketable Securities Liquidation' },
                  { value: 'InheritanceOrGift', label: 'Inheritance or Family Trust' },
                ]}
              />
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Proceed to Review & Acknowledgement
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        /* Review Step */
        <Card title="Review & Confirm Application">
          <div className="space-y-6">
            <div className="bg-[#F5F7FA] rounded-lg p-5 border border-slate-200/80 divide-y divide-slate-200 text-xs">
              <div className="pb-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Selected Product:</span>
                <span className="font-bold text-slate-800 text-sm">{selectedProduct?.name}</span>
              </div>
              <div className="py-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Product Category:</span>
                <span className="font-semibold text-slate-700">{selectedProduct?.category}</span>
              </div>
              <div className="py-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Requested Capital Allocation:</span>
                <span className="font-bold text-base text-[#163A5F]">
                  {formatCurrency(parseFloat(requestedAmount || '0'))}
                </span>
              </div>
              <div className="py-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Minimum Product Threshold:</span>
                <span className="font-medium text-slate-700">
                  {formatCurrency(selectedProduct?.minimumDeposit || 0)}
                </span>
              </div>
              <div className="py-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Primary Objective:</span>
                <span className="font-medium text-slate-700">{investmentGoal}</span>
              </div>
              <div className="pt-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Source of Funds:</span>
                <span className="font-medium text-slate-700">{sourceOfFunds}</span>
              </div>
            </div>

            {/* Terms and Disclosures Checkbox */}
            <div className="bg-slate-50 p-4 rounded-md border border-slate-200 text-xs">
              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#163A5F] focus:ring-[#163A5F]"
                />
                <span className="text-slate-600 leading-relaxed">
                  I certify that the information provided is accurate and represents my personal financial holdings. I understand that submitted applications are subject to Bank AML/KYC review, credit checks, and compliance approval by the underwriting team.
                </span>
              </label>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <Button
                variant="outline"
                size="md"
                onClick={() => setStep('form')}
                icon={<ArrowLeft className="w-4 h-4" />}
                disabled={isSubmitting}
              >
                Modify Details
              </Button>

              <Button
                variant="secondary"
                size="md"
                onClick={handleSubmitApplication}
                isLoading={isSubmitting}
                disabled={!agreedTerms}
                icon={<ShieldCheck className="w-4 h-4" />}
              >
                Submit Application to Underwriting
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
