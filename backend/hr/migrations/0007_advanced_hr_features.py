# Generated migration for advanced HR features

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('hr', '0006_hrconfiguration'),
    ]

    operations = [
        migrations.CreateModel(
            name='TrainingProgram',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('title', models.CharField(max_length=200)),
                ('description', models.TextField()),
                ('provider', models.CharField(blank=True, max_length=200)),
                ('duration_hours', models.PositiveIntegerField(default=8)),
                ('certificate_required', models.BooleanField(default=True)),
                ('cost', models.DecimalField(decimal_places=2, default=0, max_digits=10)),
                ('status', models.CharField(choices=[('active', 'Active'), ('inactive', 'Inactive'), ('archived', 'Archived')], default='active', max_length=20)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('departments', models.ManyToManyField(blank=True, related_name='training_programs', to='hr.Department')),
            ],
            options={'ordering': ['title']},
        ),
        migrations.CreateModel(
            name='PerformanceReview',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('review_period_from', models.DateField()),
                ('review_period_to', models.DateField()),
                ('performance_rating', models.CharField(choices=[('poor', 'Poor (1)'), ('below_avg', 'Below Average (2)'), ('average', 'Average (3)'), ('good', 'Good (4)'), ('excellent', 'Excellent (5)')], default='average', max_length=20)),
                ('communication_rating', models.CharField(choices=[('poor', 'Poor (1)'), ('below_avg', 'Below Average (2)'), ('average', 'Average (3)'), ('good', 'Good (4)'), ('excellent', 'Excellent (5)')], default='average', max_length=20)),
                ('teamwork_rating', models.CharField(choices=[('poor', 'Poor (1)'), ('below_avg', 'Below Average (2)'), ('average', 'Average (3)'), ('good', 'Good (4)'), ('excellent', 'Excellent (5)')], default='average', max_length=20)),
                ('attendance_rating', models.CharField(choices=[('poor', 'Poor (1)'), ('below_avg', 'Below Average (2)'), ('average', 'Average (3)'), ('good', 'Good (4)'), ('excellent', 'Excellent (5)')], default='average', max_length=20)),
                ('technical_skills_rating', models.CharField(choices=[('poor', 'Poor (1)'), ('below_avg', 'Below Average (2)'), ('average', 'Average (3)'), ('good', 'Good (4)'), ('excellent', 'Excellent (5)')], default='average', max_length=20)),
                ('strengths', models.TextField(blank=True)),
                ('improvements', models.TextField(blank=True)),
                ('goals_next_period', models.TextField(blank=True)),
                ('overall_comment', models.TextField(blank=True)),
                ('is_submitted', models.BooleanField(default=False)),
                ('submitted_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='performance_reviews', to='hr.Employee')),
                ('reviewer', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_employees', to=settings.AUTH_USER_MODEL)),
            ],
            options={'ordering': ['-review_period_to']},
        ),
        migrations.CreateModel(
            name='OnboardingTask',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('title', models.CharField(max_length=200)),
                ('description', models.TextField(blank=True)),
                ('category', models.CharField(choices=[('documentation', 'Documentation'), ('training', 'Training'), ('equipment', 'Equipment'), ('system_access', 'System Access'), ('introduction', 'Introduction')], max_length=30)),
                ('days_from_hire', models.PositiveIntegerField(default=0, help_text='Days after hiring when task should be completed')),
                ('is_mandatory', models.BooleanField(default=True)),
                ('responsible_department', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='hr.Department')),
            ],
            options={'ordering': ['days_from_hire']},
        ),
        migrations.CreateModel(
            name='EmployeeTraining',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('start_date', models.DateField()),
                ('end_date', models.DateField(blank=True, null=True)),
                ('status', models.CharField(choices=[('pending', 'Pending'), ('in_progress', 'In Progress'), ('completed', 'Completed'), ('failed', 'Failed')], default='pending', max_length=20)),
                ('score', models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
                ('certificate_url', models.URLField(blank=True)),
                ('notes', models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('employee', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='trainings', to='hr.Employee')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='hr.TrainingProgram')),
            ],
            options={'ordering': ['-start_date']},
        ),
        migrations.CreateModel(
            name='EmployeeOnboarding',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('status', models.CharField(choices=[('not_started', 'Not Started'), ('in_progress', 'In Progress'), ('completed', 'Completed'), ('delayed', 'Delayed')], default='not_started', max_length=20)),
                ('start_date', models.DateField()),
                ('expected_completion', models.DateField()),
                ('actual_completion', models.DateField(blank=True, null=True)),
                ('notes', models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('buddy_assigned', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='onboarded_employees', to='hr.Employee')),
                ('employee', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='onboarding', to='hr.Employee')),
            ],
        ),
        migrations.CreateModel(
            name='OnboardingTaskCompletion',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('status', models.CharField(choices=[('pending', 'Pending'), ('completed', 'Completed'), ('skipped', 'Skipped')], default='pending', max_length=20)),
                ('completed_at', models.DateTimeField(blank=True, null=True)),
                ('notes', models.TextField(blank=True)),
                ('completed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to=settings.AUTH_USER_MODEL)),
                ('onboarding', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='task_completions', to='hr.EmployeeOnboarding')),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='hr.OnboardingTask')),
            ],
        ),
        migrations.AddConstraint(
            model_name='performancereview',
            constraint=models.UniqueConstraint(fields=['employee', 'review_period_from', 'review_period_to'], name='unique_performance_review_period'),
        ),
        migrations.AddConstraint(
            model_name='employeetraining',
            constraint=models.UniqueConstraint(fields=['employee', 'program', 'start_date'], name='unique_employee_training'),
        ),
        migrations.AddConstraint(
            model_name='onboardingtaskcompletion',
            constraint=models.UniqueConstraint(fields=['onboarding', 'task'], name='unique_onboarding_task'),
        ),
    ]
