import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

// قراءة بس: بتقرأ جدول items زي الويب، ومفيش أي كتابة هنا.
class Expense {
  final String place;
  final double amount;
  final String note;
  final String date; // YYYY-MM-DD
  Expense(this.place, this.amount, this.note, this.date);
}

class MonthData {
  final List<Expense> expenses;
  final double custody; // مجموع العهدة + المترحّل للشهر ده
  MonthData(this.expenses, this.custody);
  double get total => expenses.fold(0, (s, e) => s + e.amount);
  double get left => custody - total;
}

double _num(dynamic v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}') ?? 0;

Future<MonthData> loadMonth(String ym) async {
  final rows = await Supabase.instance.client.from('items').select('id,data');
  final expenses = <Expense>[];
  double custody = 0;
  for (final r in rows) {
    final d = r['data'];
    if (d is! Map) continue;
    final id = '${r['id']}';
    if (id.startsWith('_profile') || id.startsWith('_ui')) continue;
    if (d['kind'] == 'exp') {
      final date = '${d['date'] ?? ''}';
      if (date.startsWith(ym)) {
        expenses.add(Expense('${d['place'] ?? ''}', _num(d['amount']), '${d['note'] ?? ''}', date));
      }
    } else if (d['kind'] == 'cust' && '${d['month'] ?? ''}' == ym) {
      custody += _num(d['amount']) + _num(d['carry']);
    }
  }
  expenses.sort((a, b) => b.date.compareTo(a.date));
  return MonthData(expenses, custody);
}

class ExpensesScreen extends StatefulWidget {
  const ExpensesScreen({super.key});
  @override
  State<ExpensesScreen> createState() => _ExpensesScreenState();
}

class _ExpensesScreenState extends State<ExpensesScreen> {
  late String _ym;
  late Future<MonthData> _future;

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _ym = '${now.year}-${now.month.toString().padLeft(2, '0')}';
    _future = loadMonth(_ym);
  }

  void _reload() => setState(() => _future = loadMonth(_ym));

  String _fmt(double v) => v.toStringAsFixed(v % 1 == 0 ? 0 : 2);

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<MonthData>(
      future: _future,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snap.hasError) {
          return Center(child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Text('مقدرتش أحمّل البيانات'),
              const SizedBox(height: 12),
              FilledButton(onPressed: _reload, child: const Text('حاول تاني')),
            ]),
          ));
        }
        final m = snap.data!;
        return RefreshIndicator(
          onRefresh: () async => _reload(),
          child: ListView(padding: const EdgeInsets.all(16), children: [
            Card(child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('عهدة الشهر: ${_fmt(m.custody)} ج.م'),
                Text('مصاريف الشهر: ${_fmt(m.total)} ج.م'),
                const SizedBox(height: 6),
                Text('الباقي: ${_fmt(m.left)} ج.م',
                    style: TextStyle(fontWeight: FontWeight.w800, color: m.left < 0 ? Colors.red : null)),
              ]),
            )),
            const SizedBox(height: 12),
            if (m.expenses.isEmpty) const Center(child: Padding(
              padding: EdgeInsets.all(24), child: Text('مفيش مصاريف للشهر ده'))),
            for (final e in m.expenses)
              ListTile(
                title: Text(e.place.isEmpty ? 'بدون مكان' : e.place),
                subtitle: Text([e.date, if (e.note.isNotEmpty) e.note].join(' · ')),
                trailing: Text('${_fmt(e.amount)} ج.م'),
              ),
          ]),
        );
      },
    );
  }
}
