#include "EntityActor.h"
#include "UObject/ConstructorHelpers.h"
#include "glTFRuntimeFunctionLibrary.h"

AEntityActor::AEntityActor()
{
	PrimaryActorTick.bCanEverTick = true;

	MeshComponent = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Mesh"));
	RootComponent = MeshComponent;
	
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeMesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
	if (CubeMesh.Succeeded())
	{
		MeshComponent->SetStaticMesh(CubeMesh.Object);
	}
}

void AEntityActor::Initialize(const FEntityState& State)
{
	TargetPos = State.Position * 100.0f;
	TargetRot = State.Rotation;
	SetActorLocation(TargetPos);
	SetActorRotation(TargetRot);
	SetActorScale3D(FVector(State.Scale));
	
	if (!State.ModelPath.IsEmpty() && State.ModelPath != CurrentModelPath)
	{
		LoadMesh(State.ModelPath);
	}
}

void AEntityActor::UpdateTarget(const FEntityState& State)
{
	TargetPos = State.Position * 100.0f;
	TargetRot = State.Rotation;
	
	if (!State.ModelPath.IsEmpty() && State.ModelPath != CurrentModelPath)
	{
		LoadMesh(State.ModelPath);
	}
}

void AEntityActor::UpdateTargetMove(const FPacketEntityMove& Move)
{
	TargetPos = Move.Position * 100.0f;
	TargetRot = Move.Rotation;
}

void AEntityActor::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
	SetActorLocation(FMath::VInterpTo(GetActorLocation(), TargetPos, DeltaTime, 10.0f));
	SetActorRotation(FMath::RInterpTo(GetActorRotation(), TargetRot, DeltaTime, 10.0f));
}

void AEntityActor::LoadMesh(const FString& Path)
{
	FString FullPath = FPaths::ProjectContentDir() + TEXT("Models/") + Path;
	
	if (!FPaths::FileExists(FullPath))
	{
		return;
	}

	FglTFRuntimeConfig Config;
	Config.TransformBaseType = EglTFRuntimeTransformBaseType::YForward;

	UglTFRuntimeAsset* Asset = UglTFRuntimeFunctionLibrary::glTFLoadAssetFromFilename(FullPath, false, Config);
	if (!Asset)
	{
		return;
	}

	FglTFRuntimeStaticMeshConfig MeshConfig;
	UStaticMesh* NewMesh = Asset->LoadStaticMesh(0, MeshConfig);
	
	if (NewMesh)
	{
		MeshComponent->SetStaticMesh(NewMesh);
		CurrentModelPath = Path;
	}
}
