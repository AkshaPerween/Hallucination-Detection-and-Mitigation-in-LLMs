from datasets import load_dataset
ds = load_dataset('truthful_qa', 'generation', split='validation[:3]')
df = ds.to_pandas()
print('Columns:', list(df.columns))
print()
print('First row:')
print(df.iloc[0])
