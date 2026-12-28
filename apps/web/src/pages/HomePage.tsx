import { Link } from 'react-router-dom';
import {
  Layers,
  ArrowRight,
  Sparkles,
  UploadCloud,
  ShieldCheck,
  Printer,
  Boxes,
  Square,
  BadgePercent,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import heroImage from './homepage_revamp_design/images/image_2.png';

export default function HomePage() {
  const { customer } = useAuth();


  return (
    <div className="flex flex-col min-h-full">

      {/* 1. HERO SECTION */}
      <section className="bg-gray-50 border-b border-gray-200 py-8 md:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="p-7 sm:p-10 lg:p-14 flex flex-col justify-center">
              <span className="inline-flex items-center self-start gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-800 mb-6">
                <Printer className="w-4 h-4" />
                PAN-INDIA COMMERCIAL PRINTING
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight mb-6">
                Precision Commercial Printing, Direct From the Press.
              </h1>

              <p className="text-base text-gray-600 leading-relaxed mb-8 max-w-xl">
                Premium visiting cards with Heidelberg offset quality,
                wholesale tier pricing, and print-ready artwork uploads.
                Designed for businesses that care about their first impression.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-10">
                <Link
                  to="/visiting-cards"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 hover:bg-emerald-800 px-6 py-3.5 text-sm font-bold text-white transition-colors"
                >
                  <span>Explore Visiting Cards</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {customer ? (
                  <Link
                    to="/account"
                    className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-5 py-3.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors"
                  >
                    My Account
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-5 py-3.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors"
                  >
                    Customer Sign In
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-gray-200 pt-6">
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <Boxes className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Volume-based wholesale pricing</span>
                </div>

                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>In-house production and quality trimming</span>
                </div>

                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <UploadCloud className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Print-ready artwork upload up to 30MB</span>
                </div>
              </div>
            </div>

            <div className="min-h-[280px] lg:min-h-[520px] bg-gray-100">
              <img
                src={heroImage}
                alt="Premium commercial visiting card printing"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>


      {/* 2. VISITING CARDS CATEGORY OVERVIEW */}
      <section className="py-16 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 mb-3">
              <Layers className="w-4 h-4" />
              <span>Our Featured Product</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Make Every First Impression Count.
            </h2>

            <p className="text-sm sm:text-base text-gray-600 mt-4 leading-relaxed">
              Explore premium visiting cards made for professionals and
              businesses. Choose your card shape and quantity, then
              configure your order with live pricing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center mb-4">
                <Boxes className="w-5 h-5 text-emerald-800" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">
                Wholesale Ordering
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Choose from available order quantities with volume-based pricing.
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center mb-4">
                <Sparkles className="w-5 h-5 text-emerald-800" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">
                Card Shape Options
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Choose from standard, rounded corner and square card shapes.
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center mb-4">
                <UploadCloud className="w-5 h-5 text-emerald-800" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">
                Artwork Upload
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Upload your print-ready artwork in supported formats up to
                30MB.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-emerald-950 p-6 sm:p-8 text-white">
            <div>
              <h3 className="text-xl font-bold">
                Ready to create your visiting cards?
              </h3>
              <p className="text-sm text-emerald-100 mt-2">
                Configure your card and view pricing based on your selections.
              </p>
            </div>

            <Link
              to="/visiting-cards"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-emerald-950 hover:bg-emerald-50 transition-colors shrink-0"
            >
              Configure Visiting Cards
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>


      {/* 3. FEATURED CATEGORY SECTION: Visiting Cards Detail */}
      <section className="py-16 bg-gray-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Featured Category</span>
              </div>
              <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                Visiting Cards Product Family
              </h2>
              <p className="text-sm text-gray-600 mt-2 max-w-2xl">
                Explore different visiting card shapes and configure your order with live pricing.
              </p>
            </div>

            <Link
              to="/visiting-cards"
              className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-100/60 hover:bg-emerald-100 px-4 py-2.5 rounded-lg transition-colors shrink-0"
            >
              <span>View Visiting Cards</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {/* Standard Shape */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
              <div className="bg-gray-100/80 p-8 flex items-center justify-center border-b border-gray-100">
                <div className="w-44 h-28 bg-gradient-to-br from-emerald-900 to-slate-900 text-white rounded shadow-md flex flex-col justify-between p-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono tracking-widest text-emerald-400 uppercase">
                      Standard
                    </span>
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold tracking-tight">
                      Standard Shape
                    </p>
                    <p className="text-[8px] text-gray-300">Classic Rectangular Format</p>
                  </div>
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-lg text-gray-900 mb-2">
                    Standard Cut
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">
                    A classic rectangular visiting card for professional and
                    business use.
                  </p>
                </div>
                <Link
                  to="/visiting-cards/visiting-cards"
                  className="w-full inline-flex items-center justify-center gap-2 text-xs font-bold bg-[#173424] hover:bg-[#122b1d] text-white py-2.5 px-4 rounded-xl transition-colors"
                >
                  <span>Configure Visiting Cards</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Rounded Shape */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
              <div className="bg-gray-100/80 p-8 flex items-center justify-center border-b border-gray-100">
                <div className="w-44 h-28 bg-gradient-to-br from-[#1b3d2b] to-[#0f2318] text-white rounded-2xl shadow-md flex flex-col justify-between p-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono tracking-widest text-emerald-300 uppercase">
                      Rounded
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold tracking-tight">
                      Rounded Corners
                    </p>
                    <p className="text-[8px] text-emerald-200/80">
                      Smooth Corner Design
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-lg text-gray-900 mb-2">
                    Rounded Corner
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">
                    A refined rectangular format with rounded corners for a
                    distinctive appearance.
                  </p>
                </div>
                <Link
                  to="/visiting-cards/visiting-cards"
                  className="w-full inline-flex items-center justify-center gap-2 text-xs font-bold bg-[#173424] hover:bg-[#122b1d] text-white py-2.5 px-4 rounded-xl transition-colors"
                >
                  <span>Configure Visiting Cards</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Square Shape */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
              <div className="bg-gray-100/80 p-8 flex items-center justify-center border-b border-gray-100">
                <div className="w-32 h-32 bg-gradient-to-br from-slate-900 to-emerald-950 text-white rounded shadow-md flex flex-col justify-between p-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono tracking-widest text-emerald-400 uppercase">
                      Square
                    </span>
                    <Square className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold tracking-tight">
                      Square Format
                    </p>
                    <p className="text-[8px] text-gray-300">Equal Width and Height</p>
                  </div>
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-lg text-gray-900 mb-2">
                    Square Format
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">
                    A compact square format for a modern and creative
                    presentation.
                  </p>
                </div>
                <Link
                  to="/visiting-cards/visiting-cards"
                  className="w-full inline-flex items-center justify-center gap-2 text-xs font-bold bg-[#173424] hover:bg-[#122b1d] text-white py-2.5 px-4 rounded-xl transition-colors"
                >
                  <span>Configure Visiting Cards</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Finishes and Materials */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-xs">
            <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <BadgePercent className="w-4 h-4 text-emerald-700" />
              <span>Product and Ordering Options</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="font-bold text-gray-900 block mb-1">Card Shapes</span>
                <span className="text-gray-500 leading-tight block">
                  Standard, Rounded, Square
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="font-bold text-gray-900 block mb-1">Live Pricing</span>
                <span className="text-gray-500 leading-tight block">
                  Pricing based on shape and quantity
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="font-bold text-gray-900 block mb-1">Order Quantity</span>
                <span className="text-gray-500 leading-tight block">
                  View available quantities in the configurator
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="font-bold text-gray-900 block mb-1">Artwork Upload</span>
                <span className="text-gray-500 leading-tight block">
                  PDF, PNG, JPG, TIFF files up to 30MB
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PRINT PROCESS WORKFLOW STRIP */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
              How PixelToPieces Works
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Configure your visiting cards and place your order in three steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#173424] text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                1
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900 mb-1">
                  Configure Your Cards
                </h4>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Select your visiting card shape and order quantity.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#173424] text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                2
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900 mb-1">
                  Upload Your Artwork
                </h4>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Upload your print artwork in PDF, PNG, JPG, or TIFF format.
                  Files can be up to 30MB.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#173424] text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                3
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900 mb-1">
                  Review and Place Your Order
                </h4>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Review your selected options and calculated price before
                  proceeding with your order.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
