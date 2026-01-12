#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "MessageTypes.h"
#include "EntityActor.generated.h"

UCLASS()
class CLIMATIC_API AEntityActor : public AActor
{
	GENERATED_BODY()
	
public:	
	AEntityActor();

	void Initialize(const FEntityState& State);
	void UpdateTarget(const FEntityState& State);
	void UpdateTargetMove(const FPacketEntityMove& Move);

protected:
	virtual void Tick(float DeltaTime) override;

private:
	UPROPERTY(VisibleAnywhere)
	UStaticMeshComponent* MeshComponent;

	FString CurrentModelPath;
	FVector TargetPos;
	FRotator TargetRot;

	void LoadMesh(const FString& Path);
};
