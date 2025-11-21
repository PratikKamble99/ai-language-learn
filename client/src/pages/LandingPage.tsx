import { Link } from 'react-router-dom';
import { 
  Brain, 
  MessageCircle, 
  Mic, 
  Trophy, 
  Star, 
  Users, 
  Zap,
  CheckCircle 
} from 'lucide-react';

const LandingPage = () => {
  const features = [
    {
      icon: <Brain className="w-8 h-8 text-primary-600" />,
      title: 'AI-Powered Learning',
      description: 'Personalized lessons adapted to your learning style and pace'
    },
    {
      icon: <MessageCircle className="w-8 h-8 text-primary-600" />,
      title: 'Real-time Conversation',
      description: 'Practice speaking with our AI tutor in natural conversations'
    },
    {
      icon: <Mic className="w-8 h-8 text-primary-600" />,
      title: 'Voice Recognition',
      description: 'Perfect your pronunciation with instant feedback and scoring'
    },
    {
      icon: <Trophy className="w-8 h-8 text-primary-600" />,
      title: 'Gamified Experience',
      description: 'Earn points, maintain streaks, and unlock achievements'
    }
  ];

  const plans = [
    {
      name: 'Free',
      price: '₹0',
      period: 'forever',
      features: [
        '3 lessons per day',
        'Basic AI chat',
        'Community support',
        'Progress tracking'
      ],
      cta: 'Get Started',
      popular: false
    },
    {
      name: 'Plus',
      price: '₹499',
      period: 'per month',
      features: [
        'Unlimited lessons',
        'Advanced AI conversation',
        'Voice practice sessions',
        'Grammar correction',
        'Priority support'
      ],
      cta: 'Start Free Trial',
      popular: true
    },
    {
      name: 'Pro',
      price: '₹999',
      period: 'per month',
      features: [
        'Everything in Plus',
        'Custom AI coach persona',
        'Advanced analytics',
        'Offline mode',
        'Personal tutor sessions'
      ],
      cta: 'Start Free Trial',
      popular: false
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Brain className="w-8 h-8 text-primary-600 mr-2" />
              <span className="text-xl font-bold text-gray-900">AI Language Tutor</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/login" className="text-gray-600 hover:text-gray-900">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-md">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-50 to-blue-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Master <span className="text-primary-600">English</span> & Any Language with
              <span className="text-primary-600"> AI Power</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Experience personalized language learning with our AI tutor. 
              Master English or learn any language through conversations, 
              perfect pronunciation, and track your progress in a gamified environment.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="btn btn-primary btn-lg">
                Start Learning Free
              </Link>
              <button className="btn btn-outline btn-lg">
                Watch Demo
              </button>
            </div>
            <div className="mt-8 flex items-center justify-center space-x-6 text-sm text-gray-500">
              <div className="flex items-center">
                <Users className="w-4 h-4 mr-1" />
                10,000+ learners
              </div>
              <div className="flex items-center">
                <Star className="w-4 h-4 mr-1 text-yellow-400" />
                4.9/5 rating
              </div>
              <div className="flex items-center">
                <Zap className="w-4 h-4 mr-1" />
                AI-powered
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* English Focus Section */}
      <section className="py-16 bg-primary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              🇺🇸 Master English with AI
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
              Perfect for English learners worldwide! Our AI tutor specializes in helping you 
              master English conversation, grammar, and pronunciation with personalized lessons.
            </p>
            <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">Business English</h3>
                <p className="text-gray-600 text-sm">Professional communication and workplace vocabulary</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">Conversational English</h3>
                <p className="text-gray-600 text-sm">Daily conversations and natural speaking patterns</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">Academic English</h3>
                <p className="text-gray-600 text-sm">IELTS, TOEFL preparation and academic writing</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose AI Language Tutor?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our advanced AI technology provides a personalized and engaging 
              language learning experience for English and 12+ other languages.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center">
                <div className="bg-primary-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Choose Your Learning Plan
            </h2>
            <p className="text-xl text-gray-600">
              Start free and upgrade as you progress
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {plans.map((plan, index) => (
              <div 
                key={index} 
                className={`card relative ${plan.popular ? 'ring-2 ring-primary-500' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-primary-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                      Most Popular
                    </span>
                  </div>
                )}
                
                <div className="card-header text-center">
                  <h3 className="text-xl font-semibold text-gray-900">{plan.name}</h3>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                    <span className="text-gray-600">/{plan.period}</span>
                  </div>
                </div>
                
                <div className="card-content">
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-center">
                        <CheckCircle className="w-5 h-5 text-success-600 mr-2 flex-shrink-0" />
                        <span className="text-gray-600">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <Link 
                    to="/register" 
                    className={`btn w-full ${plan.popular ? 'btn-primary' : 'btn-outline'} btn-md`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <Brain className="w-8 h-8 text-primary-400 mr-2" />
              <span className="text-xl font-bold">AI Language Tutor</span>
            </div>
            <p className="text-gray-400 mb-6">
              Empowering language learners worldwide with AI technology
            </p>
            <div className="flex justify-center space-x-6 text-sm text-gray-400">
              <a href="#" className="hover:text-white">Privacy Policy</a>
              <a href="#" className="hover:text-white">Terms of Service</a>
              <a href="#" className="hover:text-white">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;