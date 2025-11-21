import { useState } from 'react';
import { 
  CheckCircle, 
  AlertCircle,
  Zap,
  Download
} from 'lucide-react';

interface Plan {
  id: string;
  name: string;
  price: number;
  period: string;
  description: string;
  features: string[];
  limitations?: string[];
  popular?: boolean;
  current?: boolean;
}

const SubscriptionPage = () => {
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');

  const plans: Plan[] = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      period: 'forever',
      description: 'Perfect for getting started with English learning',
      current: true,
      features: [
        '3 lessons per day',
        'Basic AI chat (10 messages/day)',
        'Community support',
        'Progress tracking',
        'Basic pronunciation practice'
      ],
      limitations: [
        'Limited daily lessons',
        'Basic AI responses',
        'No voice analysis',
        'No offline access'
      ]
    },
    {
      id: 'plus',
      name: 'Plus',
      price: billingPeriod === 'monthly' ? 499 : 4990,
      period: billingPeriod === 'monthly' ? 'per month' : 'per year',
      description: 'Unlock advanced features for serious learners',
      popular: true,
      features: [
        'Unlimited lessons',
        'Advanced AI conversation',
        'Voice practice with scoring',
        'Grammar correction',
        'Priority support',
        'Offline lesson downloads',
        'Custom learning paths',
        'Progress analytics'
      ]
    },
    {
      id: 'pro',
      name: 'Pro',
      price: billingPeriod === 'monthly' ? 999 : 9990,
      period: billingPeriod === 'monthly' ? 'per month' : 'per year',
      description: 'Everything you need to master English completely',
      features: [
        'Everything in Plus',
        'Personal AI tutor persona',
        'Advanced analytics dashboard',
        'Live tutor sessions (2/month)',
        'Business English modules',
        'IELTS/TOEFL preparation',
        'Certificate generation',
        'API access for developers'
      ]
    }
  ];

  const currentPlan = plans.find(plan => plan.current) || plans[0];
  
  const usageStats = {
    lessonsUsed: 2,
    lessonsLimit: 3,
    messagesUsed: 7,
    messagesLimit: 10,
    voiceSessionsUsed: 0,
    voiceSessionsLimit: 0 // Free plan doesn't include voice
  };

  const billingHistory = [
    { id: 1, date: '2024-01-01', amount: 0, plan: 'Free', status: 'Active' },
  ];

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(price);
  };

  const getYearlySavings = (monthlyPrice: number) => {
    const yearlyPrice = monthlyPrice * 10; // 2 months free
    const monthlyCost = monthlyPrice * 12;
    return monthlyCost - yearlyPrice;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Subscription & Billing</h1>
              <p className="text-gray-600 mt-1">
                Manage your subscription and unlock premium features
              </p>
            </div>
            
            <div className="flex items-center space-x-3 mt-4 md:mt-0">
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setBillingPeriod('monthly')}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    billingPeriod === 'monthly' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-600'
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingPeriod('yearly')}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    billingPeriod === 'yearly' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-600'
                  }`}
                >
                  Yearly
                  <span className="ml-1 text-xs bg-green-100 text-green-800 px-1 rounded">
                    Save 17%
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Current Plan Status */}
        <div className="bg-white rounded-lg p-6 shadow-sm border mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Current Plan</h2>
              <p className="text-gray-600">You're currently on the {currentPlan.name} plan</p>
            </div>
            <div className="flex items-center space-x-2">
              {currentPlan.name === 'Free' ? (
                <div className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm font-medium">
                  Free Plan
                </div>
              ) : (
                <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                  {currentPlan.name} Plan
                </div>
              )}
            </div>
          </div>

          {/* Usage Stats for Free Plan */}
          {currentPlan.name === 'Free' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Daily Lessons</span>
                  <span className="text-gray-900">
                    {usageStats.lessonsUsed}/{usageStats.lessonsLimit}
                  </span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${(usageStats.lessonsUsed / usageStats.lessonsLimit) * 100}%` }}
                  ></div>
                </div>
              </div>
              
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">AI Messages Today</span>
                  <span className="text-gray-900">
                    {usageStats.messagesUsed}/{usageStats.messagesLimit}
                  </span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${(usageStats.messagesUsed / usageStats.messagesLimit) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}

          {currentPlan.name === 'Free' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <Zap className="w-5 h-5 text-blue-600 mt-0.5 mr-3" />
                <div>
                  <h3 className="font-medium text-blue-900 mb-1">Upgrade to unlock more</h3>
                  <p className="text-blue-700 text-sm mb-3">
                    Get unlimited lessons, advanced AI conversations, and voice practice with our premium plans.
                  </p>
                  <button className="btn btn-primary btn-sm">
                    Upgrade Now
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pricing Plans */}
        <div className="mb-12">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Plan</h2>
            <p className="text-gray-600">
              Select the perfect plan for your English learning journey
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {plans.map((plan) => (
              <div 
                key={plan.id}
                className={`bg-white rounded-lg shadow-sm border-2 transition-all duration-200 hover:shadow-md ${
                  plan.popular 
                    ? 'border-blue-500 relative' 
                    : plan.current 
                    ? 'border-green-500' 
                    : 'border-gray-200'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                      Most Popular
                    </span>
                  </div>
                )}

                {plan.current && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                      Current Plan
                    </span>
                  </div>
                )}

                <div className="p-6">
                  <div className="text-center mb-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{plan.name}</h3>
                    <div className="mb-2">
                      <span className="text-3xl font-bold text-gray-900">
                        {formatPrice(plan.price)}
                      </span>
                      <span className="text-gray-600">/{plan.period}</span>
                    </div>
                    {billingPeriod === 'yearly' && plan.price > 0 && (
                      <p className="text-sm text-green-600">
                        Save {formatPrice(getYearlySavings(plan.price / 10))} per year
                      </p>
                    )}
                    <p className="text-gray-600 text-sm mt-2">{plan.description}</p>
                  </div>

                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start">
                        <CheckCircle className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700 text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {plan.limitations && (
                    <ul className="space-y-2 mb-6 pb-6 border-b">
                      {plan.limitations.map((limitation, index) => (
                        <li key={index} className="flex items-start">
                          <AlertCircle className="w-4 h-4 text-gray-400 mr-2 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-500 text-sm">{limitation}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <button 
                    className={`btn w-full ${
                      plan.current 
                        ? 'btn-outline' 
                        : plan.popular 
                        ? 'btn-primary' 
                        : 'btn-outline'
                    }`}
                    disabled={plan.current}
                  >
                    {plan.current ? 'Current Plan' : `Upgrade to ${plan.name}`}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Feature Comparison */}
        <div className="bg-white rounded-lg shadow-sm border mb-8">
          <div className="p-6 border-b">
            <h3 className="text-lg font-semibold text-gray-900">Feature Comparison</h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Features
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Free
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Plus
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pro
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {[
                  { feature: 'Daily Lessons', free: '3', plus: 'Unlimited', pro: 'Unlimited' },
                  { feature: 'AI Conversations', free: '10 messages', plus: 'Unlimited', pro: 'Unlimited' },
                  { feature: 'Voice Practice', free: '❌', plus: '✅', pro: '✅' },
                  { feature: 'Grammar Correction', free: 'Basic', plus: 'Advanced', pro: 'Advanced' },
                  { feature: 'Progress Analytics', free: 'Basic', plus: 'Detailed', pro: 'Advanced' },
                  { feature: 'Offline Access', free: '❌', plus: '✅', pro: '✅' },
                  { feature: 'Live Tutor Sessions', free: '❌', plus: '❌', pro: '2/month' },
                  { feature: 'Business English', free: '❌', plus: 'Basic', pro: 'Complete' },
                ].map((row, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {row.feature}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                      {row.free}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                      {row.plus}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                      {row.pro}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Billing History */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Billing History</h3>
              <button className="btn btn-outline btn-sm">
                <Download className="w-4 h-4 mr-1" />
                Download All
              </button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Plan
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {billingHistory.map((bill) => (
                  <tr key={bill.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(bill.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {bill.plan}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatPrice(bill.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="badge badge-success text-xs">
                        {bill.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button className="text-blue-600 hover:text-blue-700">
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionPage;