import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { DynamicTableComponent } from './dynamic-table.component';

interface Row {
  name: string;
  role: string;
}

describe('DynamicTableComponent', () => {
  let fixture: ComponentFixture<DynamicTableComponent<Row>>;
  let component: DynamicTableComponent<Row>;
  let onEdit: jasmine.Spy;

  const rows: Row[] = [
    { name: 'Arthur J.', role: 'Architect' },
    { name: 'Sarah M.', role: 'Designer' },
  ];

  const make = (data: Row[]) => {
    onEdit = jasmine.createSpy('onEdit');
    fixture = TestBed.createComponent(DynamicTableComponent<Row>);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', data);
    fixture.componentRef.setInput('config', {
      enablePagination: false,
      columns: [
        { key: 'name', label: 'Name', sortable: true },
        { key: 'role', label: 'Role' },
        { key: 'edit', label: 'Edit', type: 'action', actionFn: onEdit },
      ],
    });
    fixture.detectChanges();
  };

  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicTableComponent, NoopAnimationsModule],
    }).compileComponents();
  });

  it('should create', () => {
    make(rows);
    expect(component).toBeTruthy();
  });

  it('renders a header cell per column and a row per item', () => {
    make(rows);
    const headers = Array.from(el().querySelectorAll('th[mat-header-cell]')).map((h) =>
      h.textContent?.trim(),
    );
    expect(headers).toEqual(['Name', 'Role', 'Edit']);
    expect(el().querySelectorAll('tr[mat-row]').length).toBe(2);
    expect(el().textContent).toContain('Sarah M.');
  });

  it('shows the empty state when there is no data', () => {
    make([]);
    expect(el().querySelectorAll('tr[mat-row]').length).toBe(0);
    expect(el().querySelector('.empty-state')?.textContent).toContain('No data found');
  });

  it('calls an action column with the clicked row', () => {
    make(rows);
    (el().querySelector('tr[mat-row] button') as HTMLButtonElement).click();
    expect(onEdit).toHaveBeenCalledWith(rows[0]);
  });

  it('picks up new data', () => {
    make(rows);
    fixture.componentRef.setInput('data', [rows[0]]);
    fixture.detectChanges();
    expect(el().querySelectorAll('tr[mat-row]').length).toBe(1);
  });
});