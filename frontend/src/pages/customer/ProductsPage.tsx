import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { productsApi } from '../../api/products';
import { BankingProduct } from '../../types/product';
import { formatCurrency } from '../../utils/formatters';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import { EmptyState } from '../../components/common/EmptyState';
import {
  Coins,
  TrendingUp,
  ArrowRight,
  Info,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';

export const ProductsPage: React.FC = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState<BankingProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Product Detail Modal State
  const [detailProduct, setDetailProduct] = useState<BankingProduct | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    const fetchProducts = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const categoryParam = selectedCategory === 'ALL' ? undefined : selectedCategory;
        const data = await productsApi.getProducts(categoryParam);
        if (isMounted) {
          setProducts(data);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              'Unable to load banking products catalog from SQL Server database.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, [selectedCategory]);

  const handleOpenDetail = async (productId: string) => {
    setIsDetailOpen(true);
    setIsDetailLoading(true);
    try {
      const data = await productsApi.getProductById(productId);
      setDetailProduct(data);
    } catch (err) {
      console.error('Failed to load product details:', err);
    } finally {
      setIsDetailLoading(false);
    }
  };

  const categories = [
    { id: 'ALL', label: 'All Portfolios' },
    { id: 'WealthAdvisory', label: 'Wealth Advisory' },
    { id: 'FixedDeposit', label: 'Fixed Term Deposits' },
    { id: 'Equities', label: 'Sustainable Equities' },
    { id: 'Lending', label: 'Secured Lending' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded bg-sky-50 text-[#163A5F] text-[11px] font-semibold mb-2">
            <Coins className="w-3.5 h-3.5" />
            <span>Product Catalog</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            Wealth Management & Advisory Products
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Institutional investment strategies, high-yield term deposits, and portfolio-backed revolving credit lines.
          </p>
        </div>

        {/* Regulatory/Demo notice */}
        <div className="bg-amber-50/80 border border-amber-200/80 rounded-md p-3 text-[11px] text-amber-900 max-w-sm">
          <p className="font-semibold flex items-center gap-1">
            <Info className="w-3.5 h-3.5 shrink-0 text-amber-700" />
            Demonstration Financial Figures
          </p>
          <p className="text-amber-800/90 mt-0.5 leading-relaxed">
            All interest rates and APYs are live seeded demo values for assessment evaluation.
          </p>
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${
              selectedCategory === cat.id
                ? 'bg-[#163A5F] text-white border-[#163A5F] shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Product List */}
      {isLoading ? (
        <div className="py-16">
          <Spinner size="lg" message="Loading banking products from SQL Server..." />
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Coins className="w-6 h-6" />}
          title="No products available in this category"
          description="Try selecting a different portfolio category or check back shortly."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedCategory('ALL')}
            >
              View All Products
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {products.map((product) => {
            return (
              <Card
                key={product.id}
                className="flex flex-col justify-between hover:border-slate-300 transition-all hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <span className="text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase">
                        {product.code}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {product.name}
                      </h3>
                    </div>
                    <Badge variant="info">{product.category}</Badge>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-5">
                    {product.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3 p-3.5 rounded-md bg-[#F5F7FA] border border-slate-100 text-xs mb-5">
                    <div>
                      <p className="text-[11px] text-slate-500 font-medium">Minimum Investment</p>
                      <p className="text-sm font-bold text-slate-800 mt-0.5">
                        {formatCurrency(product.minimumDeposit, product.currency)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {product.category === 'Lending' ? 'Borrowing Margin' : 'Yield / APY'}
                      </p>
                      <p className="text-sm font-bold text-[#2A9D8F] mt-0.5 flex items-center">
                        <TrendingUp className="w-3.5 h-3.5 mr-1" />
                        {product.interestRate ? `${product.interestRate}%` : 'Variable'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => handleOpenDetail(product.id)}
                    className="text-xs font-semibold text-[#163A5F] hover:text-[#2A9D8F] inline-flex items-center transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" />
                    Product Details
                  </button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(`/applications/new?productId=${product.id}`)}
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Apply Now
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title={detailProduct?.name || 'Product Specification'}
        subtitle={detailProduct?.code}
        maxWidth="lg"
      >
        {isDetailLoading || !detailProduct ? (
          <div className="py-8">
            <Spinner size="md" message="Loading product details from SQL Server..." />
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-md bg-[#F5F7FA] border border-slate-200">
              <p className="text-xs text-slate-700 leading-relaxed">
                {detailProduct.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Asset Category</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">{detailProduct.category}</span>
              </div>
              <div className="p-3 rounded border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Denomination Currency</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">{detailProduct.currency}</span>
              </div>
              <div className="p-3 rounded border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Minimum Allocation</span>
                <span className="font-bold text-slate-900 mt-0.5 block">
                  {formatCurrency(detailProduct.minimumDeposit, detailProduct.currency)}
                </span>
              </div>
              <div className="p-3 rounded border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Yield / Coupon APY</span>
                <span className="font-bold text-[#2A9D8F] mt-0.5 block">
                  {detailProduct.interestRate ? `${detailProduct.interestRate}% Annualized` : 'Floating Base'}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-md bg-sky-50/60 border border-sky-100 flex items-center space-x-2 text-[11px] text-[#163A5F]">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2A9D8F]" />
              <span>Available for self-directed or managed portfolio onboarding.</span>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsDetailOpen(false)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setIsDetailOpen(false);
                  navigate(`/applications/new?productId=${detailProduct.id}`);
                }}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Apply for this Product
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
